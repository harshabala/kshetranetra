'use client';

import React from 'react';

const PHASES = [
  { key: 'enriching', label: 'Enrichment', desc: 'Building world state from intelligence feeds' },
  { key: 'briefing', label: 'Briefing', desc: 'Mission parameters and theater assessment' },
  { key: 'simulating', label: 'Simulation', desc: 'Step-by-step events on the tactical map' },
  { key: 'complete', label: 'Complete', desc: 'Outcome summary and export ready' },
] as const;

export default function SimulationPhaseProgress({
  phase,
  enrichmentStep,
  eventCount,
}: {
  phase: string;
  enrichmentStep?: number;
  eventCount?: number;
}) {
  const order = ['enriching', 'briefing', 'simulating', 'complete'];
  const idx = order.indexOf(phase);
  const activeIdx = idx >= 0 ? idx : 0;

  return (
    <div className="hud-panel rounded-sm p-4 border border-hairline mb-4">
      <div className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-3">SIMULATION PIPELINE</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {PHASES.map((p, i) => {
          const done = i < activeIdx;
          const active = i === activeIdx;
          return (
            <div
              key={p.key}
              className={`px-3 py-2 rounded-sm border text-left transition ${ active ? 'border-ink bg-canvas-soft' : done ? 'border-hairline/30 bg-accent-breeze/5' : 'border-hairline bg-canvas-soft/30 opacity-50' }`}
            >
              <div className={`text-[11px] font-mono tracking-caption-mono-sm ${active ? 'text-accent-sunset' : done ? 'text-accent-breeze' : 'text-body-mid'}`}>
                {p.label}
              </div>
              <div className="text-[11px] text-body-mid mt-0.5">{p.desc}</div>
            </div>
          );
        })}
      </div>
      {phase === 'enriching' && enrichmentStep != null && enrichmentStep > 0 && (
        <div className="mt-3 font-mono text-[11px] text-body-mid">
          Enrichment step {enrichmentStep} in progress…
        </div>
      )}
      {phase === 'simulating' && (
        <div className="mt-3 font-mono text-[11px] text-body-mid">
          Live events: {eventCount ?? 0} • WebSocket stream active
        </div>
      )}
    </div>
  );
}