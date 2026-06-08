'use client';

import { useEffect } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import { ESCALATION_LEVEL_COLORS, ESCALATION_THRESHOLDS } from '@/lib/wargame-ui';
import { playWargameCue } from '@/lib/wargame-sounds';

interface EscalationFlashProps {
  level: number;
  priorLevel: number;
  onDismiss: () => void;
}

export default function EscalationFlash({ level, priorLevel, onDismiss }: EscalationFlashProps) {
  const label = ESCALATION_THRESHOLDS[level] ?? `Escalation level ${level}`;
  const color = ESCALATION_LEVEL_COLORS[Math.min(9, Math.max(0, level - 1))];
  const isNuclear = level >= 8;

  useEffect(() => {
    playWargameCue(isNuclear ? 'nuclear' : 'escalation');
  }, [isNuclear, level]);

  return (
    <div
      className={`fixed inset-0 z-[70] flex items-center justify-center ${
        isNuclear ? 'bg-hostile/20' : 'bg-canvas/90'
      } backdrop-blur-md`}
    >
      <div
        className={`hud-panel mx-4 max-w-lg border-2 px-8 py-10 text-center ${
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
          <p className="mt-3 font-mono text-[10px] text-hostile">
            Release authority protocols may apply. Review nuclear options carefully.
          </p>
        ) : null}

        <Button variant="outline-sm" type="button" className="mt-8" onClick={onDismiss}>
          Acknowledge &amp; continue
        </Button>
      </div>
    </div>
  );
}