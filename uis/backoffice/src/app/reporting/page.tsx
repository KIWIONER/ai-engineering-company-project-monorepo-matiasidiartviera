"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AuthGuard from "@/components/AuthGuard";
import {
  reportingService,
  ExecutiveKPI,
  PipelineStatusResponse,
  SalesOverviewResponse,
} from "@/services/reporting";
import {
  TrendingUp,
  Headphones,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Play,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  FileText,
} from "lucide-react";
import styles from "./reporting.module.css";

// Metadata semántica por métrica alineada con CONTEXT-company.md
const METRIC_CONFIG: Record<
  string,
  {
    displayName: string;
    description: string;
    unit: string;
    formatValue: (val: number) => string;
    targetDescription: string;
    isLowerBetter?: boolean;
  }
> = {
  mttr_hours: {
    displayName: "Tiempo Medio de Resolución (MTTR)",
    description: "SLA contractual de atención vs histórico de 48h (Roberto Díaz)",
    unit: "horas",
    formatValue: (v) => `${v.toFixed(1)} h`,
    targetDescription: "Meta contractual: < 24.0 h",
    isLowerBetter: true,
  },
  chatbot_automation_rate: {
    displayName: "Tasa de Automatización del Chatbot",
    description: "% de tickets resueltos por IA de primera línea sin escalar a agentes",
    unit: "%",
    formatValue: (v) => `${v.toFixed(1)}%`,
    targetDescription: "Meta mínima: ≥ 40.0%",
  },
  cvs_ai_scored_count: {
    displayName: "Volumen de CVs Evaluados con IA",
    description: "Cribado inteligente diario para consultores (Javier Almeida)",
    unit: "CVs",
    formatValue: (v) => `${Math.round(v)}`,
    targetDescription: "Meta diaria: ≥ 50 CVs",
  },
  avg_candidate_score: {
    displayName: "Puntuación Promedio de Compatibilidad",
    description: "Score de afinidad de talento y experiencia (escala 0 - 100)",
    unit: "pts",
    formatValue: (v) => `${v.toFixed(1)} pts`,
    targetDescription: "Meta de calidad: ≥ 70.0 pts",
  },
};

export default function ReportingDashboardPage() {
  const [kpis, setKpis] = useState<ExecutiveKPI[]>([]);
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatusResponse | null>(null);
  const [salesOverview, setSalesOverview] = useState<SalesOverviewResponse | null>(null);
  const [selectedDept, setSelectedDept] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [triggering, setTriggering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [kpisData, statusData, salesData] = await Promise.all([
        reportingService.getKPIs(selectedDept),
        reportingService.getPipelineStatus(),
        reportingService.getSalesOverview().catch(() => null),
      ]);
      setKpis(kpisData.kpis || []);
      setPipelineStatus(statusData);
      if (salesData) setSalesOverview(salesData);
    } catch (err: any) {
      setError(err.message || "Error al sincronizar datos del panel de reporte");
    } finally {
      setLoading(false);
    }
  }, [selectedDept]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleTriggerPipeline = async () => {
    try {
      setTriggering(true);
      setActionMessage(null);
      const res = await reportingService.triggerRun();
      setActionMessage(`🚀 ${res.message}`);
      // Esperar 3 segundos para que el flow en background procese y refrescar
      setTimeout(() => {
        fetchData();
        setTriggering(false);
      }, 3500);
    } catch (err: any) {
      setError(err.message || "Error al disparar el pipeline");
      setTriggering(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ON_TRACK":
        return (
          <span className={`${styles.badge} ${styles.badgeOnTrack}`}>
            <CheckCircle2 size={14} /> Cumplido
          </span>
        );
      case "AT_RISK":
        return (
          <span className={`${styles.badge} ${styles.badgeAtRisk}`}>
            <AlertTriangle size={14} /> En Riesgo
          </span>
        );
      case "BREACHED":
        return (
          <span className={`${styles.badge} ${styles.badgeBreached}`}>
            <XCircle size={14} /> Incumplido
          </span>
        );
      default:
        return (
          <span className={`${styles.badge} ${styles.badgeOnTrack}`}>
            {status}
          </span>
        );
    }
  };

  const getProgressColor = (status: string) => {
    switch (status) {
      case "ON_TRACK":
        return "#22c55e";
      case "AT_RISK":
        return "#eab308";
      case "BREACHED":
        return "#ef4444";
      default:
        return "#3b82f6";
    }
  };

  // Filtrado por departamentos
  const customerSupportKPIs = kpis.filter((k) => k.department === "customer_support");
  const talentAcquisitionKPIs = kpis.filter((k) => k.department === "talent_acquisition");

  return (
    <AuthGuard>
      <main className={styles.container}>
        {/* Header Ejecutivo */}
        <header className={styles.header}>
          <div className={styles.titleArea}>
            <span className={styles.badgeExecutive}>
              <ShieldCheck size={14} /> Panel Ejecutivo de Desempeño
            </span>
            <h1 className={styles.title}>Indicadores Clave de Negocio (KPIs)</h1>
            <p className={styles.subtitle}>
              Métricas consolidadas para Laura Mendoza (CEO) y directores de departamento — Nexova Solutions
            </p>
          </div>

          <div className={styles.headerActions}>
            <Link href="/rfps" className={styles.navLink}>
              <FileText size={16} /> Portal RFPs
            </Link>
            <Link href="/knowledge" className={styles.navLink}>
              <Sparkles size={16} /> Base de Conocimiento
            </Link>
            <Link href="/inventory/products" className={styles.navLink}>
              <Layers size={16} /> Ver Inventario
            </Link>
            <button
              onClick={fetchData}
              disabled={loading}
              className={styles.btnSecondary}
              title="Refrescar datos"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refrescar
            </button>
            <button
              onClick={handleTriggerPipeline}
              disabled={triggering}
              className={styles.btnPrimary}
            >
              <Play size={16} /> {triggering ? "Ejecutando Prefect..." : "Disparar Pipeline"}
            </button>
          </div>
        </header>

        {/* Feedback visual de acciones */}
        {actionMessage && (
          <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46", padding: "0.75rem 1rem", borderRadius: "8px", marginBottom: "1.5rem" }}>
            {actionMessage}
          </div>
        )}

        {/* Pipeline Status Banner */}
        <section className={styles.statusBanner} aria-label="Estado del Pipeline">
          <div className={styles.statusInfo}>
            <div
              className={
                pipelineStatus?.status === "COMPLETED"
                  ? styles.statusIndicator
                  : styles.statusIndicatorWarning
              }
            />
            <span>
              <strong>Estado del Pipeline Prefect 3:</strong>{" "}
              {pipelineStatus?.status || "Inactivo"}
            </span>
            {pipelineStatus?.started_at && (
              <span style={{ color: "#64748b" }}>
                · Última corrida: {new Date(pipelineStatus.started_at).toLocaleString("es-ES")}
              </span>
            )}
          </div>
          <div style={{ fontSize: "0.85rem", color: "#64748b" }}>
            <span>Granularidad: <strong>Diaria</strong></span> ·{" "}
            <span>Destino: <code>reporting.executive_kpis</code></span>
          </div>
        </section>

        {/* Controles de Filtrado */}
        <div className={styles.controlsBar}>
          <div className={styles.departmentTabs}>
            <button
              className={`${styles.tab} ${selectedDept === "all" ? styles.tabActive : ""}`}
              onClick={() => setSelectedDept("all")}
            >
              Todos los Departamentos
            </button>
            <button
              className={`${styles.tab} ${selectedDept === "customer_support" ? styles.tabActive : ""}`}
              onClick={() => setSelectedDept("customer_support")}
            >
              Atención al Cliente
            </button>
            <button
              className={`${styles.tab} ${selectedDept === "talent_acquisition" ? styles.tabActive : ""}`}
              onClick={() => setSelectedDept("talent_acquisition")}
            >
              Operaciones de Selección
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "#64748b" }}>
            <Calendar size={16} />
            <span>Ventana activa: {kpis[0]?.window_date || "Fecha actual"}</span>
          </div>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "1rem", borderRadius: "10px", marginBottom: "2rem" }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className={styles.loadingState}>
            <RefreshCw size={32} className="animate-spin" style={{ margin: "0 auto 1rem" }} />
            <p>Cargando métricas de negocio desde Supabase...</p>
          </div>
        )}

        {/* Renderizado de Secciones de Negocio */}
        {!loading && (
          <>
            {/* 0. SECCIÓN: HISTÓRICO COMERCIAL 10 AÑOS & MODELO PREDICTIVO ML */}
            {salesOverview && (
              <section className={styles.departmentSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionTitleGroup}>
                    <h2 className={styles.sectionTitle}>
                      <TrendingUp size={22} color="#10b981" /> Histórico Comercial ({salesOverview.total_months} Meses · 10 Años) &amp; Pronóstico ML
                    </h2>
                    <span className={styles.sectionLeader}>
                      Período: {salesOverview.date_range} · {salesOverview.model_metrics.model_name}
                    </span>
                  </div>
                  <span style={{ fontSize: "0.85rem", color: "#94a3b8" }}>
                    Validación R²: {(salesOverview.model_metrics.cv_r2 * 100).toFixed(1)}% · RMSE Test: ${Math.round(salesOverview.model_metrics.test_rmse_usd).toLocaleString("en-US")} USD
                  </span>
                </div>

                <div className={styles.cardsGrid} style={{ marginBottom: "1.5rem" }}>
                  <article className={styles.card}>
                    <div className={styles.cardTop}>
                      <div>
                        <h3 className={styles.cardMetricName}>Facturación Acumulada (10 Años)</h3>
                        <p className={styles.cardDescription}>Ingresos consolidados 2016–2025</p>
                      </div>
                      <span className={`${styles.badge} ${styles.badgeOnTrack}`} style={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                        120 Meses
                      </span>
                    </div>
                    <div className={styles.cardValueRow}>
                      <span className={styles.cardValue}>
                        ${(salesOverview.total_revenue_usd / 1_000_000).toFixed(2)}M
                      </span>
                    </div>
                    <div className={styles.cardTarget}>
                      <TrendingUp size={14} color="#64748b" />
                      <span className={styles.targetHighlight}>
                        Promedio mensual: ${Math.round(salesOverview.avg_monthly_revenue_usd).toLocaleString("en-US")} USD
                      </span>
                    </div>
                  </article>

                  <article className={styles.card}>
                    <div className={styles.cardTop}>
                      <div>
                        <h3 className={styles.cardMetricName}>Cierre Dic 2025 (Último Mes)</h3>
                        <p className={styles.cardDescription}>
                          {salesOverview.latest_month.active_contracts} contratos activos · Ticket medio ${Math.round(salesOverview.latest_month.avg_contract_value_usd).toLocaleString("en-US")}
                        </p>
                      </div>
                      <span className={`${styles.badge} ${styles.badgeOnTrack}`} style={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                        +{salesOverview.growth_10y_pct}%
                      </span>
                    </div>
                    <div className={styles.cardValueRow}>
                      <span className={styles.cardValue}>
                        ${Math.round(salesOverview.latest_month.revenue_usd).toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className={styles.cardTarget}>
                      <TrendingUp size={14} color="#64748b" />
                      <span className={styles.targetHighlight}>
                        Promedio Test 2024–2025: ${Math.round(salesOverview.model_metrics.test_avg_monthly_usd).toLocaleString("en-US")} USD/mes
                      </span>
                    </div>
                  </article>

                  <article className={styles.card}>
                    <div className={styles.cardTop}>
                      <div>
                        <h3 className={styles.cardMetricName}>Evaluación Modelo Predictivo</h3>
                        <p className={styles.cardDescription}>
                          Train: {salesOverview.model_metrics.train_period} · Test: {salesOverview.model_metrics.test_period}
                        </p>
                      </div>
                      <span className={`${styles.badge} ${styles.badgeOnTrack}`} style={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                        R² {salesOverview.model_metrics.cv_r2.toFixed(2)}
                      </span>
                    </div>
                    <div className={styles.cardValueRow}>
                      <span className={styles.cardValue}>
                        ±${Math.round(salesOverview.model_metrics.test_mae_usd).toLocaleString("en-US")}
                      </span>
                    </div>
                    <div className={styles.cardTarget}>
                      <TrendingUp size={14} color="#64748b" />
                      <span className={styles.targetHighlight}>
                        MAE Test (4.59% del ingreso mensual promedio)
                      </span>
                    </div>
                  </article>
                </div>

                {/* Gráficas a ancho completo (1 columna cada una) */}
                <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                  <article className={styles.card}>
                    <div className={styles.cardTop}>
                      <div>
                        <h3 className={styles.cardMetricName}>
                          Evolución Anual de Ingresos (2016 – 2025) &amp; Forecast 5 Años (2026 – 2030)
                        </h3>
                        <p className={styles.cardDescription}>
                          <span style={{ color: "#34d399", fontWeight: 700 }}>● Histórico real ($8.1M → $11.9M, +{salesOverview.growth_10y_pct}%)</span>
                          {"  ·  "}
                          <span style={{ color: "#38bdf8", fontWeight: 700 }}>● Proyección ML 5 años (2026–2030)</span>
                        </p>
                      </div>
                      <span className={`${styles.badge} ${styles.badgeOnTrack}`} style={{ whiteSpace: "nowrap", flexShrink: 0 }}>
                        10 Real + 5 Forecast
                      </span>
                    </div>
                    {(() => {
                      const hist = salesOverview.annual_series.map((d) => ({
                        year: d.year,
                        total_revenue_usd: d.total_revenue_usd,
                        is_forecast: false,
                      }));
                      const fc = salesOverview.forecast_series || [];
                      const allPts = [...hist, ...fc];
                      const W = 960;
                      const H = 260;
                      const padL = 56;
                      const padR = 28;
                      const padT = 30;
                      const padB = 32;
                      const minV = 7_500_000;
                      const maxV = Math.max(
                        14_500_000,
                        Math.ceil(Math.max(...allPts.map((p) => p.total_revenue_usd)) / 1_000_000) * 1_000_000 + 500_000
                      );
                      const plotW = W - padL - padR;
                      const plotH = H - padT - padB;
                      const pts = allPts.map((d, idx) => {
                        const x = padL + (idx / Math.max(1, allPts.length - 1)) * plotW;
                        const norm = (d.total_revenue_usd - minV) / (maxV - minV);
                        const y = padT + plotH - Math.max(0, Math.min(1, norm)) * plotH;
                        return { ...d, x, y };
                      });
                      const histPts = pts.filter((p) => !p.is_forecast);
                      const fcPts = pts.filter((p) => p.is_forecast);
                      const histLine = histPts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                      const histArea = `${histLine} L ${histPts[histPts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${histPts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
                      const fcBridge = fcPts.length > 0 ? [histPts[histPts.length - 1], ...fcPts] : [];
                      const fcLine = fcBridge.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
                      const fcArea = fcBridge.length > 0
                        ? `${fcLine} L ${fcBridge[fcBridge.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${fcBridge[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                        : "";
                      const ticks = [8_000_000, 10_000_000, 12_000_000, 14_000_000];
                      return (
                        <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", overflow: "visible" }}>
                          <defs>
                            <linearGradient id="nxRevGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10b981" stopOpacity="0.38" />
                              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
                            </linearGradient>
                            <linearGradient id="nxFcGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.02" />
                            </linearGradient>
                          </defs>
                          {ticks.map((t) => {
                            const ty = padT + plotH - ((t - minV) / (maxV - minV)) * plotH;
                            return (
                              <g key={t}>
                                <line x1={padL} y1={ty} x2={W - padR} y2={ty} stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
                                <text x={padL - 10} y={ty + 4} textAnchor="end" fill="#94a3b8" fontSize="11">
                                  ${(t / 1_000_000).toFixed(1)}M
                                </text>
                              </g>
                            );
                          })}
                          {histPts.length > 0 && (
                            <line
                              x1={histPts[histPts.length - 1].x}
                              y1={padT}
                              x2={histPts[histPts.length - 1].x}
                              y2={padT + plotH}
                              stroke="rgba(56, 189, 248, 0.35)"
                              strokeDasharray="4 4"
                            />
                          )}
                          <path d={histArea} fill="url(#nxRevGrad)" />
                          <path d={histLine} fill="none" stroke="#10b981" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                          {fcArea && <path d={fcArea} fill="url(#nxFcGrad)" />}
                          {fcLine && <path d={fcLine} fill="none" stroke="#38bdf8" strokeWidth="3" strokeDasharray="6 4" strokeLinecap="round" strokeLinejoin="round" />}
                          {pts.map((p) => (
                            <g key={p.year}>
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r="5"
                                fill="#0a0d12"
                                stroke={p.is_forecast ? "#38bdf8" : "#34d399"}
                                strokeWidth="2.5"
                              />
                              <text
                                x={p.x}
                                y={p.y - 11}
                                textAnchor="middle"
                                fill={p.is_forecast ? "#7dd3fc" : "#a7f3d0"}
                                fontSize="10.5"
                                fontWeight="700"
                              >
                                ${(p.total_revenue_usd / 1_000_000).toFixed(1)}M
                              </text>
                              <text
                                x={p.x}
                                y={H - 8}
                                textAnchor="middle"
                                fill={p.is_forecast ? "#7dd3fc" : "#cbd5e1"}
                                fontSize="11"
                                fontWeight="600"
                              >
                                {p.year}
                              </text>
                            </g>
                          ))}
                        </svg>
                      );
                    })()}
                  </article>

                  {salesOverview.learning_curve && (
                    <article className={styles.card}>
                      <div className={styles.cardTop}>
                        <div>
                          <h3 className={styles.cardMetricName}>Curva de Aprendizaje del Modelo Predictivo (Error RMSE)</h3>
                          <p className={styles.cardDescription}>
                            <span style={{ color: "#34d399", fontWeight: 700 }}>● Train (~$12k)</span>
                            {"  ·  "}
                            <span style={{ color: "#fbbf24", fontWeight: 700 }}>● Test ($207k → $52k)</span>
                          </p>
                        </div>
                        <span className={`${styles.badge} ${styles.badgeOnTrack}`}>24m → 96m</span>
                      </div>
                      {(() => {
                        const curve = salesOverview.learning_curve;
                        const W = 960;
                        const H = 240;
                        const padL = 56;
                        const padR = 28;
                        const padT = 28;
                        const padB = 32;
                        const maxErr = 225_000;
                        const plotW = W - padL - padR;
                        const plotH = H - padT - padB;
                        const pts = curve.map((pt, idx) => {
                          const x = padL + (idx / Math.max(1, curve.length - 1)) * plotW;
                          const yVal = padT + plotH - (pt.val_rmse / maxErr) * plotH;
                          const yTrain = padT + plotH - (pt.train_rmse / maxErr) * plotH;
                          return { ...pt, x, yVal, yTrain };
                        });
                        const valPath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yVal.toFixed(1)}`).join(" ");
                        const trainPath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yTrain.toFixed(1)}`).join(" ");
                        const ticks = [0, 75_000, 150_000, 225_000];
                        return (
                          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", overflow: "visible" }}>
                            {ticks.map((t) => {
                              const ty = padT + plotH - (t / maxErr) * plotH;
                              return (
                                <g key={t}>
                                  <line x1={padL} y1={ty} x2={W - padR} y2={ty} stroke="rgba(148,163,184,0.16)" strokeDasharray="3 3" />
                                  <text x={padL - 10} y={ty + 4} textAnchor="end" fill="#94a3b8" fontSize="11">
                                    ${Math.round(t / 1000)}k
                                  </text>
                                </g>
                              );
                            })}
                            <path d={valPath} fill="none" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d={trainPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray="5 3" strokeLinecap="round" />
                            {pts.map((p) => (
                              <g key={p.months}>
                                <circle cx={p.x} cy={p.yVal} r="5" fill="#0a0d12" stroke="#fbbf24" strokeWidth="2.5" />
                                <text x={p.x} y={p.yVal - 11} textAnchor="middle" fill="#fde68a" fontSize="10.5" fontWeight="700">
                                  ${Math.round(p.val_rmse / 1000)}k
                                </text>
                                <circle cx={p.x} cy={p.yTrain} r="4" fill="#10b981" />
                                <text x={p.x} y={H - 8} textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="600">
                                  {p.label} ({p.months}m)
                                </text>
                              </g>
                            ))}
                          </svg>
                        );
                      })()}
                    </article>
                  )}
                </div>
              </section>
            )}

            {/* 1. SECCIÓN: ATENCIÓN AL CLIENTE */}
            {(selectedDept === "all" || selectedDept === "customer_support") && (
              <section className={styles.departmentSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionTitleGroup}>
                    <h2 className={styles.sectionTitle}>
                      <Headphones size={22} color="#2563eb" /> Atención al Cliente (Outsourcing)
                    </h2>
                    <span className={styles.sectionLeader}>
                      Líder de Área: Roberto Díaz · 30 agentes
                    </span>
                  </div>
                  <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                    Objetivo: Reducir backlog y acelerar resolución con IA
                  </span>
                </div>

                {customerSupportKPIs.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p className={styles.emptyStateTitle}>Sin métricas registradas en este período</p>
                    <p>Ejecuta el pipeline de Prefect para procesar los eventos de telemetría de soporte.</p>
                  </div>
                ) : (
                  <div className={styles.cardsGrid}>
                    {customerSupportKPIs.map((kpi) => {
                      const cfg = METRIC_CONFIG[kpi.metric_name] || {
                        displayName: kpi.metric_name,
                        description: "Indicador operativo de soporte",
                        unit: "",
                        formatValue: (v: number) => `${v}`,
                        targetDescription: `Target: ${kpi.target_value}`,
                      };

                      // Cálculo porcentual para barra de progreso
                      const progressPct =
                        kpi.metric_name === "chatbot_automation_rate"
                          ? Math.min(100, Math.max(0, (kpi.metric_value / kpi.target_value) * 100))
                          : Math.min(100, Math.max(0, 100 - (kpi.metric_value / 48.0) * 100));

                      return (
                        <article key={kpi.kpi_id} className={styles.card}>
                          <div className={styles.cardTop}>
                            <div>
                              <h3 className={styles.cardMetricName}>{cfg.displayName}</h3>
                              <p className={styles.cardDescription}>{cfg.description}</p>
                            </div>
                            {getStatusBadge(kpi.sla_status)}
                          </div>

                          <div className={styles.cardValueRow}>
                            <span className={styles.cardValue}>
                              {cfg.formatValue(kpi.metric_value)}
                            </span>
                          </div>

                          <div className={styles.cardTarget}>
                            <TrendingUp size={14} color="#64748b" />
                            <span className={styles.targetHighlight}>{cfg.targetDescription}</span>
                          </div>

                          <div className={styles.progressBar}>
                            <div
                              className={styles.progressFill}
                              style={{
                                width: `${progressPct}%`,
                                backgroundColor: getProgressColor(kpi.sla_status),
                              }}
                            />
                          </div>

                          <div className={styles.cardMeta}>
                            <span>Período: {kpi.window_date} ({kpi.window_granularity})</span>
                            <span>ID: {kpi.kpi_id.slice(0, 8)}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 2. SECCIÓN: OPERACIONES DE SELECCIÓN */}
            {(selectedDept === "all" || selectedDept === "talent_acquisition") && (
              <section className={styles.departmentSection}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionTitleGroup}>
                    <h2 className={styles.sectionTitle}>
                      <UserCheck size={22} color="#16a34a" /> Operaciones de Selección (Core Business)
                    </h2>
                    <span className={styles.sectionLeader}>
                      Líder de Área: Javier Almeida · 40 consultores de talento
                    </span>
                  </div>
                  <span style={{ fontSize: "0.85rem", color: "#64748b" }}>
                    Objetivo: Automatizar el cribado de CVs mediante scoring asistido por IA
                  </span>
                </div>

                {talentAcquisitionKPIs.length === 0 ? (
                  <div className={styles.emptyState}>
                    <p className={styles.emptyStateTitle}>Sin métricas registradas en este período</p>
                    <p>Ejecuta el pipeline de Prefect para procesar los eventos de scoring de candidatos.</p>
                  </div>
                ) : (
                  <div className={styles.cardsGrid}>
                    {talentAcquisitionKPIs.map((kpi) => {
                      const cfg = METRIC_CONFIG[kpi.metric_name] || {
                        displayName: kpi.metric_name,
                        description: "Indicador operativo de selección",
                        unit: "",
                        formatValue: (v: number) => `${v}`,
                        targetDescription: `Target: ${kpi.target_value}`,
                      };

                      const progressPct =
                        kpi.target_value > 0
                          ? Math.min(100, Math.max(0, (kpi.metric_value / kpi.target_value) * 100))
                          : 0;

                      return (
                        <article key={kpi.kpi_id} className={styles.card}>
                          <div className={styles.cardTop}>
                            <div>
                              <h3 className={styles.cardMetricName}>{cfg.displayName}</h3>
                              <p className={styles.cardDescription}>{cfg.description}</p>
                            </div>
                            {getStatusBadge(kpi.sla_status)}
                          </div>

                          <div className={styles.cardValueRow}>
                            <span className={styles.cardValue}>
                              {cfg.formatValue(kpi.metric_value)}
                            </span>
                          </div>

                          <div className={styles.cardTarget}>
                            <TrendingUp size={14} color="#64748b" />
                            <span className={styles.targetHighlight}>{cfg.targetDescription}</span>
                          </div>

                          <div className={styles.progressBar}>
                            <div
                              className={styles.progressFill}
                              style={{
                                width: `${progressPct}%`,
                                backgroundColor: getProgressColor(kpi.sla_status),
                              }}
                            />
                          </div>

                          <div className={styles.cardMeta}>
                            <span>Período: {kpi.window_date} ({kpi.window_granularity})</span>
                            <span>ID: {kpi.kpi_id.slice(0, 8)}</span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </AuthGuard>
  );
}
