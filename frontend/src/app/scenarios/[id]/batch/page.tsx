'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import PageWrapper from '@/components/PageWrapper';
import { postApi, fetchApi } from '@/lib/api';

type BatchRunResult = {
  id: string;
  scenario_id: string;
  user_id: string;
  run_count: number;
  status: string;
  child_run_ids: string[];
  summary: {
    runs: number;
    completed: number;
    failed: number;
    outcomes: Record<string, number>;
    avg_events: number;
  } | null;
  created_at: string;
  completed_at: string | null;
};

const OUTCOME_COLORS: Record<string, string> = {
  attacker_wins: HUD.red,
  defender_wins: HUD.cyan,
  stalemate: HUD.amber,
};

export default function BatchSimulationPage() {
  const { id } = useParams();
  const scenarioId = Array.isArray(id) ? id[0] : id;
  const [runCount, setRunCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BatchRunResult | null>(null);
  const [progress, setProgress] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scenarioId) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setProgress(`Running ${runCount} Monte Carlo simulations...`);

    try {
      const batch = await postApi<BatchRunResult>('/api/batch-runs', {
        scenario_id: scenarioId,
        run_count: runCount,
      });
      setResult(batch);
      setProgress(
        batch.status === 'complete'
          ? `Completed ${batch.summary?.completed ?? 0} of ${batch.run_count} runs`
          : `Batch status: ${batch.status}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch simulation failed');
      setProgress(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!result?.id) return;
    setLoading(true);
    setError(null);
    try {
      const refreshed = await fetchApi<BatchRunResult>(`/api/batch-runs/${result.id}`);
      setResult(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh batch run');
    } finally {
      setLoading(false);
    }
  };

  const outcomes = result?.summary?.outcomes ?? {};
  const totalOutcomes = Object.values(outcomes).reduce((sum, count) => sum + count, 0);

  return (
    <PageWrapper
      title="MONTE CARLO BATCH"
      subtitle={`Scenario ${scenarioId ?? ''} — run the same scenario multiple times with stochastic variation`}
    >
      <div className="max-w-4xl mx-auto space-y-8 pb-20">
        <form
          onSubmit={handleSubmit}
          className="bg-canvas-soft/40 border border-hairline p-6 space-y-6"
        >
          <div>
            <label
              htmlFor="run-count"
              className="block text-[11px] uppercase tracking-caption-mono-sm text-ink/60 mb-2"
            >
              Run Count (2–10)
            </label>
            <input
              id="run-count"
              type="number"
              min={2}
              max={10}
              value={runCount}
              onChange={(e) => setRunCount(Number(e.target.value))}
              className="w-full bg-canvas border border-hairline text-ink px-4 py-2 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-accent-breeze"
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !scenarioId}
            className="w-full border border-accent-breeze text-ink uppercase tracking-caption-mono-sm text-xs py-3 hover:bg-canvas-soft disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Running Batch...' : 'Batch Simulate'}
          </button>
        </form>

        {progress && (
          <div className="border border-accent-breeze/20 bg-accent-breeze/5 p-4 text-ink text-xs font-mono uppercase tracking-wider animate-pulse">
            {progress}
          </div>
        )}

        {error && (
          <div className="border border-hostile/40 bg-hostile/10 p-4 text-hostile text-xs font-mono">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-6">
            <div className="bg-canvas-soft/40 border border-hairline p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-ink text-sm font-normal uppercase tracking-caption-mono-sm border-l-2 border-accent-breeze pl-3">
                  Batch Results
                </h2>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={loading}
                  className="text-[11px] uppercase tracking-caption-mono-sm text-ink/70 hover:text-ink"
                >
                  Refresh
                </button>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[11px] uppercase mb-6">
                <div>
                  <div className="text-body-mid">Status</div>
                  <div className="text-ink">{result.status}</div>
                </div>
                <div>
                  <div className="text-body-mid">Completed</div>
                  <div className="text-ink">
                    {result.summary?.completed ?? 0} / {result.run_count}
                  </div>
                </div>
                <div>
                  <div className="text-body-mid">Avg Events</div>
                  <div className="text-ink">{result.summary?.avg_events ?? 0}</div>
                </div>
                <div>
                  <div className="text-body-mid">Batch ID</div>
                  <div className="text-ink/70 truncate">{result.id}</div>
                </div>
              </div>

              <div className="mb-4">
                <div className="text-[11px] text-body-mid uppercase mb-2">Child Runs</div>
                <div className="flex flex-wrap gap-2">
                  {result.child_run_ids.map((runId) => (
                    <span
                      key={runId}
                      className="text-[11px] font-mono border border-hairline px-2 py-1 text-accent-twilight"
                    >
                      {runId.slice(0, 8)}...
                    </span>
                  ))}
                </div>
              </div>

              {result.summary && (
                <div>
                  <div className="text-[11px] text-body-mid uppercase mb-3">
                    Outcome Distribution
                  </div>
                  <div className="space-y-3">
                    {Object.entries(outcomes).map(([label, count]) => {
                      const pct = totalOutcomes > 0 ? (count / totalOutcomes) * 100 : 0;
                      const color = OUTCOME_COLORS[label] ?? '#7d8187';
                      return (
                        <div key={label}>
                          <div className="flex justify-between text-[11px] uppercase mb-1">
                            <span style={{ color }}>{label.replace(/_/g, ' ')}</span>
                            <span className="text-ink/60">
                              {count} ({pct.toFixed(0)}%)
                            </span>
                          </div>
                          <div className="h-2 bg-white/5 rounded-sm overflow-hidden">
                            <div
                              className="h-full transition-all duration-500"
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}