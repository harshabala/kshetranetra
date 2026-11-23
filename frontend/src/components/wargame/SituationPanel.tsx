'use client';

import { Eyebrow } from '@/components/ui';

interface SituationPanelProps {
  situation: string;
  simTime: string;
  turn: number;
  activeDomains?: string[];
}

export default function SituationPanel({
  situation,
  simTime,
  turn,
  activeDomains = [],
}: SituationPanelProps) {
  const turnSummaryId = 'situation-turn-summary';

  return (
    <section
      id="wargame-situation"
      className="hud-panel overflow-hidden"
      aria-labelledby="situation-report-heading"
    >
      <div className="border-b border-hairline bg-canvas-soft px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Eyebrow id="situation-report-heading" className="text-accent-sunset">
            Situation report
          </Eyebrow>
          <div
            id={turnSummaryId}
            className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-caption-mono-sm hud-text-readable"
            aria-live="polite"
            aria-atomic="true"
          >
            <span>Turn {turn}</span>
            <span className="text-hairline" aria-hidden>
              |
            </span>
            <span>{simTime}</span>
          </div>
        </div>
      </div>

      <div className="relative px-4 py-5 sm:px-6 sm:py-6">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-accent-sunset/60 via-accent-sunset/20 to-transparent"
          aria-hidden
        />
        <p
          className="font-sans text-body-lg leading-relaxed text-ink sm:text-[1.05rem] sm:leading-8"
          aria-live="polite"
          aria-atomic="true"
          aria-describedby={turnSummaryId}
        >
          {situation}
        </p>

        {activeDomains.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-2" role="list" aria-label="Active domains">
            {activeDomains.map((domain) => (
              <span
                key={domain}
                role="listitem"
                className="rounded-sm border border-hairline bg-canvas-soft px-2 py-1 font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-breeze"
              >
                {domain}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}