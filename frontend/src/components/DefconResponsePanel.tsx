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
      <div className="flex gap-4 border-b border-white/5 pb-4">
        {systems.map(sys => (
          <button
            key={sys.system_name}
            onClick={() => setSelectedSystem(sys)}
            className={`px-4 py-2 border transition-all text-xs font-bold leading-none ${
              selectedSystem.system_name === sys.system_name ? 'border-[#ffbf00] text-[#ffbf00] bg-[#ffbf00]/10' : 'border-white/10 text-white/40 hover:text-white hover:border-white/30'
            }`}
          >
            {sys.origin}: {sys.system_name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Readiness Scale */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-4 bg-[#111] border border-white/5">
            <div className="text-[10px] text-white/30 mb-4 tracking-widest leading-none">Status Spectrum</div>
            <div className="space-y-2">
              {selectedSystem.levels.map((lvl, index) => {
                const isCurrent = lvl.level === selectedSystem.current_status || lvl.name === selectedSystem.current_status;
                return (
                  <div 
                    key={index}
                    className={`p-3 border flex items-center justify-between transition-all ${
                      isCurrent ? 'border-white shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'border-white/5 opacity-40'
                    }`}
                    style={{ borderLeftColor: lvl.color, borderLeftWidth: '4px' }}
                  >
                    <div>
                      <div className="font-black text-white" style={{ color: isCurrent ? 'white' : lvl.color }}>{lvl.name}</div>
                      <div className="text-[9px] text-white/40">{selectedSystem.system_name} {lvl.level}</div>
                    </div>
                    {isCurrent && (
                      <div className="text-[10px] bg-white text-black px-1.5 py-0.5 font-black animate-pulse">ACTIVE</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Directives */}
        <div className="lg:col-span-3">
          <div className="h-full p-6 border border-white/10 bg-[#0a0a0a] space-y-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 text-[120px] font-black text-white/5 pointer-events-none tracking-tighter leading-none select-none">
              {selectedSystem.current_status}
            </div>

            <header className="relative">
              <h2 className="text-4xl font-black text-white italic tracking-tighter leading-none">Operational Directives</h2>
              <p className="text-[#ffbf00] text-xs font-bold mt-2">CURRENT POSTURE: {selectedSystem.current_status}</p>
            </header>

            <div className="space-y-6 relative">
              <section>
                <h4 className="text-[10px] text-white/30 font-bold mb-3 tracking-widest leading-none">Protocol Description</h4>
                <p className="text-white/70 text-xs italic leading-relaxed normal-case">
                  {selectedSystem.levels.find(l => l.level === selectedSystem.current_status || l.name === selectedSystem.current_status)?.description}
                </p>
              </section>

              <section>
                <h4 className="text-[10px] text-white/30 font-bold mb-3 tracking-widest leading-none">Standard Response Actions</h4>
                <div className="space-y-2">
                  {[
                    "Recall all leave personnel to duty stations immediately.",
                    "Verify secure communication channels with strategic nuclear command.",
                    "Disperse mobile ICBM launchers to pre-determined deployment zones.",
                    "Enable secondary launch triggers (Dead Hand protocols) for remote nodes.",
                    "Civil defense shift to 24-hour underground shelter readiness."
                  ].map((action, i) => (
                    <div key={i} className="flex gap-3 text-xs lowercase">
                      <span className="text-[#ffbf00] font-black">[{i+1}]</span>
                      <span className="text-white/60">{action}</span>
                    </div>
                  ))}
                </div>
              </section>

              <div className="pt-6 border-t border-white/5 flex flex-wrap gap-4">
                <div className="flex-1 p-3 bg-white/5 border border-white/10">
                  <div className="text-[9px] text-white/30 mb-1 leading-none uppercase">Threat Level</div>
                  <div className="text-white font-bold leading-none">CRITICAL / IMMINENT</div>
                </div>
                <div className="flex-1 p-3 bg-white/5 border border-white/10">
                  <div className="text-[9px] text-white/30 mb-1 leading-none uppercase">Response Auth</div>
                  <div className="text-[#ff0040] font-bold leading-none italic uppercase">POTUS / NCA-1</div>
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
