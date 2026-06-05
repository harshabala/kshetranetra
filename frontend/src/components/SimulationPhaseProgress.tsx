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
    <div className="hud-panel rounded-2xl p-4 border border-[#c9983a]/20 mb-4">
      <div className="font-mono text-[9px] tracking-[0.3em] text-[#c9983a] mb-3">SIMULATION PIPELINE</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {PHASES.map((p, i) => {
          const done = i < activeIdx;
          const active = i === activeIdx;
          return (
            <div
              key={p.key}
              className={`px-3 py-2 rounded-lg border text-left transition ${
                active
                  ? 'border-[#c9983a] bg-[#c9983a]/10'
                  : done
                    ? 'border-[#00ff41]/30 bg-[#00ff41]/5'
                    : 'border-white/10 bg-black/30 opacity-50'
              }`}
            >
              <div className={`text-[10px] font-mono tracking-widest ${active ? 'text-[#c9983a]' : done ? 'text-[#00ff41]' : 'text-white/40'}`}>
                {p.label}
              </div>
              <div className="text-[9px] text-white/50 mt-0.5">{p.desc}</div>
            </div>
          );
        })}
      </div>
      {phase === 'enriching' && enrichmentStep != null && enrichmentStep > 0 && (
        <div className="mt-3 font-mono text-[10px] text-white/50">
          Enrichment step {enrichmentStep} in progress…
        </div>
      )}
      {phase === 'simulating' && (
        <div className="mt-3 font-mono text-[10px] text-white/50">
          Live events: {eventCount ?? 0} • WebSocket stream active
        </div>
      )}
    </div>
  );
}