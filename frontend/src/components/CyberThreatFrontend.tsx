'use client';

import React, { useState } from 'react';

interface CyberCap {
  country: string;
  cyber_command: string;
  offensive_capability: number;
  defensive_capability: number;
  key_units: string[];
  specializations: string[];
  budget_est_billion: number;
}

interface Props {
  capabilities: CyberCap[];
}

const CyberThreatFrontend: React.FC<Props> = ({ capabilities }) => {
  const [selectedCountry, setSelectedCountry] = useState<CyberCap | null>(null);

  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Capability Overview */}
        <div className="lg:col-span-1 space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
          {capabilities.map(cap => (
            <div 
              key={cap.country}
              onClick={() => setSelectedCountry(cap)}
              className={`p-4 border cursor-pointer transition-all ${
                selectedCountry?.country === cap.country ? 'border-[#00e5ff] bg-[#00e5ff]/10' : 'border-white/5 bg-[#111] hover:border-white/20'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <span className="text-xl font-black text-white italic tracking-tighter">{cap.country}</span>
                <span className="text-[10px] text-white/30">{cap.cyber_command}</span>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-[10px]">
                  <span className="text-white/40">Offensive</span>
                  <span className="text-[#00e5ff] font-bold">{Math.round(cap.offensive_capability * 100)}%</span>
                </div>
                <div className="h-1 bg-white/5 overflow-hidden">
                  <div className="h-full bg-[#00e5ff]" style={{ width: `${cap.offensive_capability * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Detailed Intelligence */}
        <div className="lg:col-span-2">
          {selectedCountry ? (
            <div className="h-full p-8 border border-[#00e5ff]/30 bg-[#0d0f15] space-y-8 relative overflow-hidden shadow-2xl shadow-[#00e5ff]/5">
              <div className="absolute top-0 right-0 p-4 text-[120px] font-black text-white/5 pointer-events-none select-none italic leading-none">{selectedCountry.country}</div>
              
              <header className="relative border-b border-white/10 pb-6">
                <h2 className="text-4xl font-black text-white italic tracking-tighter leading-none">Cyber Warfare Posture</h2>
                <div className="text-xs text-[#00e5ff] font-bold mt-2">UNIT: {selectedCountry.cyber_command}</div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
                <div className="space-y-6">
                  <section>
                    <h4 className="text-[10px] text-white/30 font-bold mb-3 tracking-widest leading-none">Known Entities / APT Groups</h4>
                    <div className="space-y-2">
                      {selectedCountry.key_units.map(unit => (
                        <div key={unit} className="flex items-center gap-3">
                          <div className="w-1.5 h-1.5 bg-[#00e5ff] rotate-45" />
                          <span className="text-xs text-white/80">{unit}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[10px] text-white/30 font-bold mb-3 tracking-widest leading-none">Operational Specializations</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedCountry.specializations.map(spec => (
                        <span key={spec} className="px-2 py-1 bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[9px] text-[#00e5ff] font-bold">{spec}</span>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-6">
                  <section className="p-4 bg-white/5 border border-white/10">
                    <h4 className="text-[10px] text-white/30 font-bold mb-4 tracking-widest leading-none">Strategic Metrics</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[10px] text-white/60">Estimated Budget</span>
                        <span className="text-lg font-bold text-white">${selectedCountry.budget_est_billion}B</span>
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[10px] text-white/60">Defensive Rating</span>
                        <span className="text-lg font-bold text-[#00ff41]">{Math.round(selectedCountry.defensive_capability * 100)}/100</span>
                      </div>
                    </div>
                  </section>
                  
                  <div className="p-4 border border-[#ff0040]/30 bg-[#ff0040]/5 text-[9px] text-[#ff0040] leading-relaxed italic">
                    <span className="font-black block mb-1">Electronic Intelligence Note</span>
                    Offensive capability includes zero-day stockpile depth and persistence metrics across air-gapped networks.
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-white/5">
                <div className="text-[10px] text-white/20 italic normal-case text-right leading-none">
                  Source: Cyberspace Solarium Commission / Open Source Intel (OSINT) // Last Sync: 2024.Q2
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-white/5 bg-[#111] text-white/20 uppercase tracking-[0.2em] text-xs">
              Select Combatant for Cyber Lifecycle Intelligence
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CyberThreatFrontend;
