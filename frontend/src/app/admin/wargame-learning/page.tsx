'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import Badge from '@/components/Badge';
import { formatApiError } from '@/lib/api-errors';
import { useApiData } from '@/hooks/useApiData';
import type { WargameLearningAggregate } from '@/lib/wargame';

const EMPTY_AGGREGATES: WargameLearningAggregate[] = [];

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

export default function AdminWargameLearningPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData<WargameLearningAggregate[]>(
    '/api/admin/wargame-learning',
    EMPTY_AGGREGATES,
  );

  const aggregates = data ?? [];

  const totalStarts = aggregates.reduce((acc, curr) => acc + curr.tutorial_starts, 0);
  const totalCompleted = aggregates.reduce((acc, curr) => acc + curr.completed_tutorials, 0);
  const totalSubmittedChecks = aggregates.reduce((acc, curr) => acc + curr.submitted_checks, 0);
  const totalCorrectChecks = aggregates.reduce((acc, curr) => acc + curr.correct_checks, 0);
  const totalReflections = aggregates.reduce((acc, curr) => acc + curr.reflections, 0);

  const overallCompletionRate = totalStarts > 0 ? totalCompleted / totalStarts : 0;
  const overallLearningCheckCompletionRate =
    totalCompleted > 0 ? totalSubmittedChecks / totalCompleted : 0;
  const overallComprehensionRate =
    totalSubmittedChecks > 0 ? totalCorrectChecks / totalSubmittedChecks : 0;
  const overallReflectionRate =
    totalSubmittedChecks > 0 ? totalReflections / totalSubmittedChecks : 0;

  return (
    <PageWrapper
      title="LEARNING OUTCOMES"
      subtitle="AGGREGATE COMPREHENSION & COMPLETION METRICS // ZERO PII"
      isDemoData={isDemoData}
      error={apiError}
      loading={loading}
      stats={[
        { label: 'Tutorial Starts', value: String(totalStarts), color: 'text-ink' },
        { label: 'Completed Tutorials', value: String(totalCompleted), color: 'text-accent-twilight' },
        {
          label: 'Learning-check Completion Rate',
          value: formatPercent(overallLearningCheckCompletionRate),
          color: 'text-accent-breeze',
        },
        {
          label: 'Comprehension Rate',
          value: formatPercent(overallComprehensionRate),
          color: 'text-accent-breeze',
        },
        {
          label: 'Reflection Rate',
          value: formatPercent(overallReflectionRate),
          color: 'text-accent-sunset',
        },
      ]}
    >
      <div className="mx-auto max-w-7xl space-y-8 pb-20">
        {error && (
          <div className="font-mono text-xs uppercase text-hostile" role="alert">
            SYSTEM_ERROR: {formatApiError(error)}
          </div>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="font-mono text-xs font-normal uppercase tracking-caption-mono-sm text-ink">
                Scenario Pack Learning Breakdown
              </h2>
              <Badge label="AGGREGATE ONLY" variant="info" />
            </div>
            <p className="font-mono text-[11px] text-body-mid">
              Zero PII · No user IDs · No session IDs · No individual responses
            </p>
          </div>

          {aggregates.length === 0 ? (
            <div className="border border-hairline bg-canvas p-8 text-center font-mono text-xs text-body-mid">
              No tutorial sessions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto border border-hairline bg-canvas">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-hairline bg-canvas-soft/40 text-[10px] uppercase tracking-caption-mono-sm text-body-mid">
                    <th className="p-4">Scenario Pack</th>
                    <th className="p-4 text-right">Starts</th>
                    <th className="p-4 text-right">Completed</th>
                    <th className="p-4 text-right">Completion Rate</th>
                    <th className="p-4 text-right">Learning-check Rate</th>
                    <th className="p-4 text-right">Submitted Checks</th>
                    <th className="p-4 text-right">Correct Checks</th>
                    <th className="p-4 text-right">Comprehension</th>
                    <th className="p-4 text-right">Reflections</th>
                    <th className="p-4 text-right">Reflection Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {aggregates.map((agg) => (
                    <tr
                      key={`${agg.scenario_pack_slug}@${agg.scenario_pack_version}`}
                      className="hover:bg-canvas-soft/30"
                    >
                      <td className="p-4 font-normal text-ink">
                        <span className="text-ink">{agg.scenario_pack_slug}</span>
                        <span className="ml-2 text-[10px] text-body-mid">
                          v{agg.scenario_pack_version}
                        </span>
                      </td>
                      <td className="p-4 text-right text-body">{agg.tutorial_starts}</td>
                      <td className="p-4 text-right text-body">{agg.completed_tutorials}</td>
                      <td className="p-4 text-right text-accent-twilight">
                        {formatPercent(agg.completion_rate)}
                      </td>
                      <td className="p-4 text-right text-accent-breeze">
                        {formatPercent(agg.learning_check_completion_rate)}
                      </td>
                      <td className="p-4 text-right text-body">{agg.submitted_checks}</td>
                      <td className="p-4 text-right text-body">{agg.correct_checks}</td>
                      <td className="p-4 text-right font-bold text-accent-breeze">
                        {formatPercent(agg.comprehension_rate)}
                      </td>
                      <td className="p-4 text-right text-body">{agg.reflections}</td>
                      <td className="p-4 text-right text-accent-sunset">
                        {formatPercent(agg.reflection_rate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </PageWrapper>
  );
}
