'use client';

import React, { useState } from 'react';

interface DefconLevel {
  level: number | string;
  name: string;
  description: string;
  color: string;
  requirements?: string[];
}

interface AlertSystem {
  system_name: string;
  origin: string;
  levels: DefconLevel[];
  current_status: number | string;
}

interface Props {
  systems: AlertSystem[];
}

const DefconResponsePanel: React.FC<Props> = ({ systems }) => {
  const [selectedSystem, setSelectedSystem] = useState<AlertSystem>(systems[0]);

  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="flex gap-4 border-b border-hairline pb-4">
        {systems.map(sys => (
          <button
            key={sys.system_name}
            onClick={() => setSelectedSystem(sys)}
            className={`px-4 py-2 border transition-all text-xs font-normal leading-none ${ selectedSystem.system_name === sys.system_name ? 'border-hairline text-accent-sunset bg-canvas-soft' : 'border-hairline text-body-mid hover:text-ink hover:border-white/30' }`}
          >
            {sys.origin}: {sys.system_name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Readiness Scale */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 bg-canvas-card border border-hairline">
            <div className="text-[11px] text-body-mid mb-4 tracking-caption-mono-sm leading-none">Status Spectrum</div>
            <div className="space-y-2">
              {selectedSystem.levels.map((lvl, index) => {
                const isCurrent = lvl.level === selectedSystem.current_status || lvl.name === selectedSystem.current_status;
                return (
                  <div 
                    key={index}
                    className={`p-3 border flex items-center justify-between transition-all ${ isCurrent ? 'border-white border-hairline' : 'border-hairline opacity-40' }`}
                    style={{ borderLeftColor: lvl.color, borderLeftWidth: '4px' }}
                  >
                    <div>
                      <div className="font-normal text-ink" style={{ color: isCurrent ? 'white' : lvl.color }}>{lvl.name}</div>
                      <div className="text-[11px] text-body-mid">{selectedSystem.system_name} {lvl.level}</div>
                    </div>
                    {isCurrent && (
                      <div className="text-[11px] bg-white text-black px-1.5 py-0.5 font-normal animate-pulse">ACTIVE</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Directives */}
        <div className="lg:col-span-3">
          <div className="h-full p-6 border border-hairline bg-canvas space-y-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 text-[120px] font-normal text-ink/5 pointer-events-none tracking-tighter leading-none select-none">
              {selectedSystem.current_status}
            </div>

            <header className="relative">
              <h2 className="text-4xl font-normal text-ink italic tracking-tighter leading-none">Operational Directives</h2>
              <p className="text-accent-sunset text-xs font-normal mt-2">CURRENT POSTURE: {selectedSystem.current_status}</p>
            </header>

            <div className="space-y-6 relative">
              <section>
                <h4 className="text-[11px] text-body-mid font-normal mb-3 tracking-caption-mono-sm leading-none">Protocol Description</h4>
                <p className="text-ink/70 text-xs italic leading-relaxed normal-case">
                  {selectedSystem.levels.find(l => l.level === selectedSystem.current_status || l.name === selectedSystem.current_status)?.description}
                </p>
              </section>

              <section>
                <h4 className="text-[11px] text-body-mid font-normal mb-3 tracking-caption-mono-sm leading-none">Standard Response Actions</h4>
                <div className="space-y-2">
                  {[
                    "Recall all leave personnel to duty stations immediately.",
                    "Verify secure communication channels with strategic nuclear command.",
                    "Disperse mobile ICBM launchers to pre-determined deployment zones.",
                    "Enable secondary launch triggers (Dead Hand protocols) for remote nodes.",
                    "Civil defense shift to 24-hour underground shelter readiness."
                  ].map((action, i) => (
                    <div key={i} className="flex gap-3 text-xs lowercase">
                      <span className="text-accent-sunset font-normal">[{i+1}]</span>
                      <span className="text-ink/60">{action}</span>
                    </div>
                  ))}
                </div>
              </section>

              <div className="pt-6 border-t border-hairline flex flex-wrap gap-4">
                <div className="flex-1 p-3 bg-white/5 border border-hairline">
                  <div className="text-[11px] text-body-mid mb-1 leading-none uppercase">Threat Level</div>
                  <div className="text-ink font-normal leading-none">CRITICAL / IMMINENT</div>
                </div>
                <div className="flex-1 p-3 bg-white/5 border border-hairline">
                  <div className="text-[11px] text-body-mid mb-1 leading-none uppercase">Response Auth</div>
                  <div className="text-hostile font-normal leading-none italic uppercase">POTUS / NCA-1</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DefconResponsePanel;
