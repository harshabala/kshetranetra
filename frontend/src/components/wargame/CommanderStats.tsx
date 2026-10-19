'use client';

import { useEffect, useMemo, useState } from 'react';
import { Eyebrow } from '@/components/ui';
import {
  GRADE_STYLES,
  computeCommanderRating,
  getLifetimeSummary,
  recordCommanderWar,
  type CommanderRatingInput,
  type CommanderWarRecord,
} from '@/lib/commander-stats';

interface CommanderStatsProps extends CommanderRatingInput {
  sessionId: string;
  playerSide: string;
  scenarioTitle?: string;
  showLifetime?: boolean;
}

export default function CommanderStats({
  sessionId,
  playerSide,
  scenarioTitle,
  showLifetime = true,
  outcome,
  turnHistory,
  cumulativeScore,
  finalScene,
  resolvedState,
}: CommanderStatsProps) {
  const [record, setRecord] = useState<CommanderWarRecord | null>(null);

  const rating = useMemo(
    () =>
      computeCommanderRating({
        outcome,
        turnHistory,
        cumulativeScore,
        finalScene,
        resolvedState,
      }),
    [outcome, turnHistory, cumulativeScore, finalScene, resolvedState]
  );

  useEffect(() => {
    const saved = recordCommanderWar(sessionId, {
      outcome,
      turnHistory,
      cumulativeScore,
      finalScene,
      resolvedState,
      playerSide,
      scenarioTitle,
    });
    setRecord(saved);
  }, [
    sessionId,
    playerSide,
    scenarioTitle,
    outcome,
    turnHistory,
    cumulativeScore,
    finalScene,
    resolvedState,
  ]);

  // Re-read the stored lifetime totals once this war's record has been saved.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lifetime = useMemo(() => getLifetimeSummary(), [record]);
  const style = GRADE_STYLES[rating.grade];

  return (
    <section
      className={`mt-6 rounded-sm border bg-canvas-soft p-4 sm:p-5 ${style.border} ${style.glow}`}
    >
      <Eyebrow className="text-accent-sunset">Commander rating</Eyebrow>

      <div className="mt-3 flex flex-wrap items-end gap-4">
        <div>
          <p className={`font-sans text-5xl font-normal tracking-display-lg ${style.color}`}>
            {rating.grade}
          </p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-caption-mono-sm text-body-mid">
            {style.label} · {rating.score}/100
          </p>
        </div>

        <div className="flex flex-wrap gap-3 font-mono text-[10px] text-body-mid">
          <StatPill label="Escalation peak" value={`${rating.escalationPeak}/10`} />
          <StatPill label="Nuclear taken" value={String(rating.nuclearChoicesTaken)} />
          <StatPill label="Nuclear avoided" value={String(rating.nuclearChoicesAvoided)} />
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <BreakdownBar label="Outcome" value={rating.breakdown.outcome} max={40} />
        <BreakdownBar label="Performance" value={rating.breakdown.performance} max={25} />
        <BreakdownBar label="Discipline" value={rating.breakdown.discipline} max={15} />
        <BreakdownBar label="Nuclear ROE" value={rating.breakdown.nuclear} max={10} signed />
      </div>

      {showLifetime && lifetime.warsPlayed > 0 ? (
        <div className="mt-4 border-t border-hairline pt-4">
          <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
            Career record
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-body-mid">
            <span>
              Wars: <span className="text-ink">{lifetime.warsPlayed}</span>
            </span>
            <span>
              Wins: <span className="text-accent-breeze">{lifetime.wins}</span>
            </span>
            <span>
              Avg score:{' '}
              <span className={lifetime.averageScore >= 0 ? 'text-accent-breeze' : 'text-hostile'}>
                {lifetime.averageScore >= 0 ? '+' : ''}
                {lifetime.averageScore}
              </span>
            </span>
            {lifetime.bestGrade ? (
              <span>
                Best rating:{' '}
                <span className={GRADE_STYLES[lifetime.bestGrade].color}>
                  {lifetime.bestGrade}
                </span>{' '}
                ({lifetime.bestRating}/100)
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded-sm border border-hairline bg-canvas px-2 py-1">
      <span className="text-body-mid">{label}: </span>
      <span className="text-ink">{value}</span>
    </span>
  );
}

function BreakdownBar({
  label,
  value,
  max,
  signed = false,
}: {
  label: string;
  value: number;
  max: number;
  signed?: boolean;
}) {
  const width = signed
    ? Math.min(100, Math.max(0, ((value + 5) / (max + 5)) * 100))
    : Math.min(100, Math.max(0, (value / max) * 100));
  const tone =
    value < 0 ? 'bg-hostile/70' : value >= max * 0.75 ? 'bg-accent-breeze/70' : 'bg-accent-sunset/60';

  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
        <span>{label}</span>
        <span className="text-ink">
          {signed && value > 0 ? '+' : ''}
          {value}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-canvas">
        <div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}