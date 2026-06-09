import React from 'react';

export const SIMULATION_DISCLAIMER_TEXT =
  'Fictional simulation for entertainment. Not a forecast, not military advice, not affiliated with any government.';

interface SimulationDisclaimerProps {
  className?: string;
}

export function SimulationDisclaimer({ className = '' }: SimulationDisclaimerProps) {
  return (
    <aside
      role="note"
      aria-label="Simulation content disclaimer"
      className={`rounded-sm border border-hairline bg-canvas-soft/60 px-3 py-2 text-center ${className}`.trim()}
    >
      <p className="font-mono text-[10px] leading-relaxed tracking-caption-mono-sm text-body-mid">
        {SIMULATION_DISCLAIMER_TEXT}
      </p>
    </aside>
  );
}

export default SimulationDisclaimer;