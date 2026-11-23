'use client';

import { Eyebrow } from '@/components/ui';
import type { HiddenObjective } from '@/lib/wargame';

interface HiddenObjectiveTrackerProps {
  objective: HiddenObjective | null | undefined;
  currentTurn: number;
  met: boolean | null | undefined;
}

function statusLabel(met: boolean | null | undefined): string {
  if (met === true) return 'Achieved';
  if (met === false) return 'Failed';
  return 'In progress';
}

export default function HiddenObjectiveTracker({
  objective,
  currentTurn,
  met,
}: HiddenObjectiveTrackerProps) {
  if (!objective) return null;

  const revealed = currentTurn >= objective.reveal_at_turn;
  const status = statusLabel(met);

  return (
    <section className="hud-panel overflow-hidden" aria-label="Hidden objective tracker">
      <div className="border-b border-hairline px-4 py-2">
        <Eyebrow className="text-body-mid">Classified objective</Eyebrow>
      </div>
      <div className="space-y-2 p-4 font-mono text-[11px]">
        {revealed ? (
          <>
            <p className="text-body-mid">{objective.label}</p>
            <p
              className={
                met === true
                  ? 'text-accent-breeze'
                  : met === false
                    ? 'text-hostile'
                    : 'text-accent-sunset'
              }
            >
              Status: {status}
            </p>
          </>
        ) : (
          <p className="text-body-mid">
            Objective: <span className="text-accent-sunset">?</span>
            <span className="ml-2 text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
              Reveals turn {objective.reveal_at_turn}
            </span>
          </p>
        )}
      </div>
    </section>
  );
}