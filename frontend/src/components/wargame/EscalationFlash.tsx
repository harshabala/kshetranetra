'use client';

import { useEffect } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import WargameMotionOverlay from '@/components/wargame/WargameMotionOverlay';
import { ESCALATION_LEVEL_COLORS, ESCALATION_THRESHOLDS } from '@/lib/wargame-ui';
import { playWargameCue } from '@/lib/wargame-sounds';

interface EscalationFlashProps {
  open: boolean;
  level: number;
  priorLevel: number;
  onDismiss: () => void;
}

export default function EscalationFlash({
  open,
  level,
  priorLevel,
  onDismiss,
}: EscalationFlashProps) {
  const label = ESCALATION_THRESHOLDS[level] ?? `Escalation level ${level}`;
  const color = ESCALATION_LEVEL_COLORS[Math.min(9, Math.max(0, level - 1))];
  const isNuclear = level >= 8;

  useEffect(() => {
    if (!open) return;
    playWargameCue(isNuclear ? 'nuclear' : 'escalation');
  }, [isNuclear, level, open]);

  return (
    <WargameMotionOverlay
      open={open}
      zIndexClass="z-[70]"
      className={isNuclear ? 'bg-hostile/20 backdrop-blur-md' : 'bg-canvas/90 backdrop-blur-md'}
      backdropClassName={isNuclear ? 'wargame-nuclear-vignette' : undefined}
    >
      <div
        className={`hud-panel wargame-modal-panel mx-auto max-w-lg border-2 px-8 py-10 text-center ${
          isNuclear ? 'border-hostile/60 animate-pulse' : 'border-accent-sunset/40'
        }`}
      >
        <Eyebrow className={isNuclear ? 'text-hostile' : 'text-accent-sunset'}>
          Escalation threshold crossed
        </Eyebrow>

        <div className="mt-6 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
          {priorLevel}/10 → <span style={{ color }}>{level}/10</span>
        </div>

        <h2
          className="mt-4 font-sans text-display-sm font-normal tracking-display-sm"
          style={{ color }}
        >
          {isNuclear ? 'Nuclear brink' : 'Escalation climb'}
        </h2>

        <p className="mt-4 font-sans text-body-sm leading-relaxed text-ink">{label}</p>

        {isNuclear ? (
          <p className="mt-3 font-mono text-[11px] text-hostile">
            Release authority protocols may apply. Review nuclear options carefully.
          </p>
        ) : null}

        <Button variant="outline-sm" type="button" className="mt-8" onClick={onDismiss}>
          Acknowledge &amp; continue
        </Button>
      </div>
    </WargameMotionOverlay>
  );
}