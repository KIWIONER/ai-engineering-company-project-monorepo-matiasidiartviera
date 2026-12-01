'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Candidate } from '@/types/candidate';
import { getCandidateById } from '@/services/trackerApi';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import ErrorMessage from '@/components/ui/ErrorMessage';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function CandidateCVPage({ params }: PageProps) {
  const { id: candidateId } = use(params);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getCandidateById(candidateId)
      .then((data) => {
        if (active) setCandidate(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Error cargando el CV.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [candidateId]);

  if (loading) {
    return (
      <div className="py-16">
        <LoadingSpinner message="Generando vista de Curriculum Vitae..." size="lg" />
      </div>
    );
  }

  if (error || !candidate) {
    return (
      <div className="max-w-3xl mx-auto py-8 space-y-4">
        <ErrorMessage title="CV no disponible" message={error || 'Candidato no encontrado.'} />
        <Link
          href={`/scoring/candidates/${candidateId}`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 hover:underline"
        >
          &larr; Volver al expediente
        </Link>
      </div>
    );
  }

  const years = candidate.years_of_experience ?? 0;
  const position = candidate.position || 'Especialista';
  const score = candidate.score_ia ?? 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <Link
          href={`/scoring/candidates/${candidate.id}`}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 bg-[#121721]/90 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-400/50 hover:text-emerald-300 transition-all"
        >
          <span>&larr;</span>
          <span>Volver al Expediente</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-all cursor-pointer"
        >
          Imprimir / Guardar PDF
        </button>
      </div>

      {/* Documento CV */}
      <article className="rounded-2xl border border-stone-300 bg-[#f8f6f0] text-slate-900 p-8 sm:p-12 shadow-xl space-y-8">
        <header className="border-b-2 border-emerald-700/30 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-800">
              Nexova Talent Repository · CV Verificado
            </p>
            <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
              {candidate.name}
            </h1>
            <p className="text-lg font-semibold text-emerald-800 mt-0.5">
              {position}
            </p>
          </div>
          <div className="text-sm text-slate-700 space-y-1 sm:text-right">
            {candidate.email && <p>{candidate.email}</p>}
            {candidate.phone && <p>{candidate.phone}</p>}
            <p className="font-mono text-xs text-slate-500">ID Candidato: #{candidate.id}</p>
          </div>
        </header>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-900">
            Resumen Profesional
          </h2>
          <p className="text-sm leading-relaxed text-slate-700">
            Profesional en el área de <strong>{position}</strong> con{' '}
            <strong>{years} {years === 1 ? 'año' : 'años'} de experiencia</strong> en entornos
            corporativos y tecnológicos. Perfil evaluado por el motor de cribado inteligente de
            Nexova Solutions con una compatibilidad técnica de <strong>{score}/100</strong>.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-900">
            Experiencia Destacada
          </h2>
          <div className="rounded-xl border border-stone-300 bg-white/80 p-4 space-y-1">
            <div className="flex items-center justify-between text-sm font-bold text-slate-900">
              <span>{position} — Proyectos B2B &amp; Escalado Operativo</span>
              <span className="text-xs font-medium text-slate-500">
                {years} años de trayectoria
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Liderazgo en entrega de objetivos clave del rol, colaboración transversal con equipos
              multidisciplinares, optimización de procesos y cumplimiento estricto de indicadores de calidad.
            </p>
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl border border-stone-300 bg-white/80 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-2">
              Estado en Proceso
            </h3>
            <p className="text-sm text-slate-800">
              Etapa actual: <strong>{candidate.stage || 'SCREENING'}</strong>
            </p>
            <p className="text-sm text-slate-800 mt-1">
              Estado: <strong>{candidate.status || 'PENDING'}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-stone-300 bg-white/80 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900 mb-2">
              Evaluación IA Nexova
            </h3>
            <p className="text-sm text-slate-800">
              Score de afinidad: <strong>{score} / 100</strong>
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Documento generado para revisión interna del equipo de Selección.
            </p>
          </div>
        </section>
      </article>
    </div>
  );
}
