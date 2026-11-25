'use client';

import { Eyebrow } from '@/components/ui';
import type { ForceStatus } from '@/lib/wargame';
import { countryLabel } from '@/lib/wargame-ui';

interface ForceReadoutProps {
  forcesStatus: Record<string, ForceStatus>;
  playerSide?: string;
}

function readinessColor(value: number): string {
  if (value >= 0.8) return 'bg-accent-breeze';
  if (value >= 0.6) return 'bg-accent-sunset';
  if (value >= 0.4) return 'bg-orange-500';
  return 'bg-hostile';
}

export default function ForceReadout({ forcesStatus, playerSide }: ForceReadoutProps) {
  const entries = Object.entries(forcesStatus).sort(([a], [b]) => {
    if (a === playerSide) return -1;
    if (b === playerSide) return 1;
    return a.localeCompare(b);
  });

  if (entries.length === 0) {
    return (
      <section className="hud-panel p-4 font-mono text-[11px] text-body-mid">
        No force status available.
      </section>
    );
  }

  return (
    <section className="hud-panel overflow-hidden font-mono">
      <div className="border-b border-hairline bg-canvas-soft px-4 py-3">
        <Eyebrow className="text-body-mid">Forces status</Eyebrow>
      </div>

      <div className="divide-y divide-hairline">
        {entries.map(([code, status]) => {
          const pct = Math.round(status.readiness * 100);
          const isPlayer = code === playerSide;
          return (
            <div
              key={code}
              className={`px-4 py-3 ${isPlayer ? 'bg-accent-breeze/5' : ''}`}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-normal text-ink">
                    {countryLabel(code)}
                  </span>
                  <span className="text-[11px] text-body-mid">{code}</span>
                  {isPlayer ? (
                    <span className="rounded border border-accent-breeze/30 px-1.5 py-0.5 text-[11px] uppercase text-accent-breeze">
                      You
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] text-body-mid">{pct}% ready</span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-canvas-mid">
                <div
                  className={`h-full transition-all duration-300 ${readinessColor(status.readiness)}`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              {status.notable ? (
                <p className="mt-2 text-[11px] text-body-mid">{status.notable}</p>
              ) : null}

              {status.losses.length > 0 ? (
                <ul className="mt-2 space-y-1">
                  {status.losses.map((loss, i) => (
                    <li key={i} className="text-[11px] text-hostile">
                      − {loss}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}