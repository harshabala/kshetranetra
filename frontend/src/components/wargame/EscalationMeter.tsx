'use client';

import { useEffect, useRef, useState } from 'react';
import { ESCALATION_LEVEL_COLORS } from '@/lib/wargame-ui';

interface EscalationMeterProps {
  level: number;
  compact?: boolean;
}

export default function EscalationMeter({ level, compact = false }: EscalationMeterProps) {
  const prevLevel = useRef(level);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    if (prevLevel.current !== level) {
      setPulsing(true);
      const timer = window.setTimeout(() => setPulsing(false), 1200);
      prevLevel.current = level;
      return () => window.clearTimeout(timer);
    }
  }, [level]);

  const clamped = Math.max(1, Math.min(10, level));
  const color = ESCALATION_LEVEL_COLORS[clamped - 1];

  if (compact) {
    return (
      <div
        className={`flex items-center gap-2 rounded-sm border border-hairline bg-canvas-soft px-3 py-2 font-mono ${
          pulsing ? 'animate-pulse' : ''
        }`}
      >
        <span className="text-[8px] uppercase tracking-caption-mono-sm text-body-mid">
          Escalation
        </span>
        <span className="text-[12px] font-normal" style={{ color }}>
          {clamped}/10
        </span>
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-canvas-mid sm:w-24">
          <div
            className="h-full transition-all duration-700"
            style={{ width: `${clamped * 10}%`, backgroundColor: color }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`hud-panel p-4 font-mono ${pulsing ? 'ring-1 ring-hostile/40' : ''}`}>
      <p className="text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
        Escalation ladder
      </p>
      <div className="mt-3 flex items-end gap-1">
        {Array.from({ length: 10 }).map((_, i) => {
          const rung = i + 1;
          const active = rung <= clamped;
          const rungColor = ESCALATION_LEVEL_COLORS[i];
          return (
            <div
              key={rung}
              className={`flex-1 rounded-sm transition-all duration-500 ${
                active ? 'opacity-100' : 'opacity-25'
              } ${rung === clamped && pulsing ? 'animate-pulse' : ''}`}
              style={{
                height: `${12 + i * 3}px`,
                backgroundColor: active ? rungColor : '#1e293b',
              }}
              title={`Level ${rung}`}
            />
          );
        })}
      </div>
      <p className="mt-3 text-[11px]" style={{ color }}>
        Level {clamped} active
      </p>
    </div>
  );
}