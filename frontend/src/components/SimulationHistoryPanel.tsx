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
  if (s.includes('complete') || s.includes('done')) return 'text-hud-green';
  if (s.includes('run') || s.includes('active') || s.includes('sim')) return 'text-hud-amber';
  if (s.includes('fail') || s.includes('error')) return 'text-hud-red';
  return 'text-hud-cyan';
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
    <div className="hud-panel flex h-full flex-col border-l border-white/10 rounded-none">
      <div className="border-b border-white/10 p-4">
        <p className="hud-kicker text-kn-friendly">Simulation History</p>
        <p className="mt-2 text-sm text-gray-500">Recent scenarios — load any run for playback.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {loading && (
          <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4 text-sm text-hud-green animate-pulse font-mono">
            LOADING_SCENARIO_ARCHIVE...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-[22px] border border-hud-red/30 bg-hud-red/10 p-4 text-sm text-hud-red font-mono">
            ARCHIVE_FAULT: {error}
          </div>
        )}

        {!loading && !error && scenarios.length === 0 && (
          <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-gray-500">
            No scenarios yet. Launch a simulation from the prompt to build your history.
          </div>
        )}

        {!loading &&
          !error &&
          scenarios.map((scenario) => (
            <div
              key={scenario.id}
              className="rounded-[22px] border border-white/10 bg-white/[0.03] px-4 py-3 text-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] tracking-[0.22em] text-kn-friendly truncate">
                    {scenario.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-gray-300 line-clamp-2">
                    {scenario.prompt_text || 'Untitled scenario'}
                  </p>
                  <div className="mt-2 flex items-center gap-3 text-[10px] font-mono text-gray-500">
                    <span>{formatDate(scenario.created_at)}</span>
                    <span className={statusColor(scenario.status)}>{scenario.status.toUpperCase()}</span>
                  </div>
                </div>
                <Link
                  href={`/scenario/${scenario.id}`}
                  className="shrink-0 rounded-full border border-kn-friendly/30 bg-kn-friendly/10 px-3 py-1.5 text-[10px] font-mono tracking-[0.22em] text-kn-friendly transition hover:border-kn-highlight/40 hover:text-kn-highlight"
                >
                  LOAD
                </Link>
              </div>
            </div>
          ))}
      </div>

      <div className="border-t border-white/10 p-4">
        <Link
          href="/scenarios"
          className="block text-center text-[10px] font-mono tracking-[0.22em] text-kn-warning hover:text-kn-highlight transition"
        >
          OPEN FULL LIBRARY →
        </Link>
      </div>
    </div>
  );
}