'use client';

import { Button, Eyebrow } from '@/components/ui';
import type { OutcomeType } from '@/lib/wargame';
import { OUTCOME_STYLES } from '@/lib/wargame-ui';

interface OutcomeCardProps {
  outcome: OutcomeType;
  scoreDelta: number;
  situation: string;
  onNewWar: () => void;
}

export default function OutcomeCard({
  outcome,
  scoreDelta,
  situation,
  onNewWar,
}: OutcomeCardProps) {
  const style = OUTCOME_STYLES[outcome] || OUTCOME_STYLES.stalemate;

  return (
    <section className={`hud-panel border-l-4 p-5 sm:p-6 ${style.border}`}>
      <Eyebrow className={style.color}>War concluded</Eyebrow>
      <h3 className={`mt-2 font-sans text-display-xs tracking-display-sm ${style.color}`}>
        {style.label}
      </h3>
      <p className="mt-4 font-sans text-body-md leading-relaxed text-body">
        {situation}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
        <span>
          Score delta:{' '}
          <span className={scoreDelta >= 0 ? 'text-accent-breeze' : 'text-hostile'}>
            {scoreDelta >= 0 ? '+' : ''}
            {scoreDelta}
          </span>
        </span>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button variant="primary" type="button" onClick={onNewWar}>
          Start new war
        </Button>
        <Button variant="outline-sm" href="/play">
          Return to hub
        </Button>
      </div>
      <p className="mt-4 font-mono text-[11px] text-body-mid">
        Full after-action report available in Phase 6.
      </p>
    </section>
  );
}