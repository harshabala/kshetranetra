'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { FluidOrb } from '@/components/ui';
import { ESCALATION_LEVEL_COLORS } from '@/lib/wargame-ui';

interface EscalationMeterProps {
  level: number;
  compact?: boolean;
  maxLevel?: number;
}

export default function EscalationMeter({ level, compact = false, maxLevel = 10 }: EscalationMeterProps) {
  const safeMaxLevel = Math.max(1, maxLevel);
  const prevLevel = useRef(level);
  const [pulsing, setPulsing] = useState(false);
  const [displayColor, setDisplayColor] = useState(
    ESCALATION_LEVEL_COLORS[Math.max(0, Math.min(9, level - 1))]
  );

  useEffect(() => {
    const clamped = Math.max(1, Math.min(safeMaxLevel, level));
    const nextColor = ESCALATION_LEVEL_COLORS[Math.min(9, clamped - 1)];
    setDisplayColor(nextColor);

    if (level > prevLevel.current) {
      setPulsing(true);
      const timer = window.setTimeout(() => setPulsing(false), 2200);
      prevLevel.current = level;
      return () => window.clearTimeout(timer);
    }
    if (prevLevel.current !== level) {
      prevLevel.current = level;
    }
  }, [level, safeMaxLevel]);

  const clamped = Math.max(1, Math.min(safeMaxLevel, level));
  const color = ESCALATION_LEVEL_COLORS[Math.min(9, clamped - 1)];
  const meterLabel = `Escalation level ${clamped} of ${safeMaxLevel}`;
  const fillScale = clamped / safeMaxLevel;

  if (compact) {
    return (
      <div
        className="wargame-escalation-pulse flex items-center gap-2 rounded-sm border border-hairline bg-canvas-soft px-3 py-2 font-mono"
        data-pulsing={pulsing ? 'true' : 'false'}
        role="meter"
        aria-label={meterLabel}
        aria-valuemin={1}
        aria-valuemax={safeMaxLevel}
        aria-valuenow={clamped}
        aria-valuetext={`Level ${clamped}`}
        style={{ '--escalation-meter-color': displayColor } as CSSProperties}
      >
        <span className="text-[11px] uppercase tracking-caption-mono-sm hud-text-readable">
          Escalation
        </span>
        <span className="text-[12px] font-normal" style={{ color }} aria-hidden>
          {clamped}/{safeMaxLevel}
        </span>
        <div
          className="h-1.5 w-16 overflow-hidden rounded-full bg-canvas-mid sm:w-24"
          role="progressbar"
          aria-hidden
          aria-valuemin={1}
          aria-valuemax={safeMaxLevel}
          aria-valuenow={clamped}
        >
          <div
            className="wargame-escalation-meter-fill h-full w-full origin-left"
            style={{
              transform: `scaleX(${fillScale})`,
              '--escalation-meter-color': displayColor,
            } as CSSProperties}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`hud-panel p-4 font-mono ${pulsing ? 'ring-1 ring-hostile/40' : ''}`}
      role="meter"
      aria-label={meterLabel}
      aria-valuemin={1}
      aria-valuemax={safeMaxLevel}
      aria-valuenow={clamped}
      aria-valuetext={`Level ${clamped} active`}
    >
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-caption-mono-sm hud-text-readable">
          Escalation ladder
        </p>
        <div aria-hidden="true">
          <FluidOrb size={22} color={color} className="opacity-80 transition-opacity hover:opacity-100" />
        </div>
      </div>
      <div className="mt-3 flex items-end gap-1" aria-hidden>
        {Array.from({ length: safeMaxLevel }).map((_, i) => {
          const rung = i + 1;
          const active = rung <= clamped;
          const rungColor = ESCALATION_LEVEL_COLORS[Math.min(9, i)];
          return (
            <div
              key={rung}
              className={`flex-1 rounded-sm transition-[opacity,filter] duration-[250ms] ease-out ${
                active ? 'opacity-100' : 'opacity-25'
              } ${rung === clamped && pulsing ? 'wargame-escalation-rung-pulse' : ''}`}
              style={{
                height: `${12 + i * 3}px`,
                backgroundColor: active ? rungColor : '#1e293b',
              }}
              title={`Level ${rung}`}
            />
          );
        })}
      </div>
      <p className="mt-3 text-[11px] transition-colors duration-[250ms] ease-out" style={{ color }}>
        Level {clamped} active
      </p>
    </div>
  );
}
