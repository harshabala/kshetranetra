'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { listScenarios } from '@/lib/api';
import type { Scenario } from '@/lib/types';

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function statusColor(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('complete') || s.includes('done')) return 'text-ink';
  if (s.includes('run') || s.includes('active') || s.includes('sim')) return 'text-accent-sunset';
  if (s.includes('fail') || s.includes('error')) return 'text-hostile';
  return 'text-accent-twilight';
}

export default function SimulationHistoryPanel() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listScenarios()
      .then((data) => {
        if (!cancelled) {
          const sorted = [...data].sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
          );
          setScenarios(sorted.slice(0, 10));
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load scenarios');
          setScenarios([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="hud-panel flex h-full flex-col border-l border-hairline rounded-none">
      <div className="border-b border-hairline p-4">
        <p className="hud-kicker text-kn-friendly">Simulation History</p>
        <p className="mt-2 text-sm text-body-mid">Recent scenarios — load any run for playback.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading && (
          <div className="rounded-sm border border-hairline bg-white/[0.03] p-4 text-sm text-ink animate-pulse font-mono">
            LOADING_SCENARIO_ARCHIVE...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-sm border border-hostile/30 bg-hostile/10 p-4 text-sm text-hostile font-mono">
            ARCHIVE_FAULT: {error}
          </div>
        )}

        {!loading && !error && scenarios.length === 0 && (
          <div className="rounded-sm border border-hairline bg-white/[0.03] p-4 text-sm leading-7 text-body-mid">
            No scenarios yet. Launch a simulation from the prompt to build your history.
          </div>
        )}

        {!loading &&
          !error &&
          scenarios.map((scenario) => (
            <div
              key={scenario.id}
              className="rounded-sm border border-hairline bg-white/[0.03] px-4 py-3 text-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[11px] tracking-caption-mono-sm text-kn-friendly truncate">
                    {scenario.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-body line-clamp-2">
                    {scenario.prompt_text || 'Untitled scenario'}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[11px] font-mono text-body-mid">
                    <span>{formatDate(scenario.created_at)}</span>
                    <span className={statusColor(scenario.status)}>{scenario.status.toUpperCase()}</span>
                  </div>
                </div>
                <Link
                  href={`/scenario/${scenario.id}`}
                  className="shrink-0 rounded-full border border-kn-friendly/30 bg-kn-friendly/10 px-3 py-1.5 text-[11px] font-mono tracking-caption-mono-sm text-kn-friendly transition hover:border-kn-highlight/40 hover:text-kn-highlight"
                >
                  LOAD
                </Link>
              </div>
            </div>
          ))}
      </div>

      <div className="border-t border-hairline p-4">
        <Link
          href="/scenarios"
          className="block text-center text-[11px] font-mono tracking-caption-mono-sm text-kn-warning hover:text-kn-highlight transition"
        >
          OPEN FULL LIBRARY →
        </Link>
      </div>
    </div>
  );
}