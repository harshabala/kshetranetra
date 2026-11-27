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
              role="button"
              tabIndex={0}
              aria-label={`Select ${cap.country} cyber capabilities`}
              onClick={() => setSelectedCountry(cap)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCountry(cap);
                }
              }}
              className={`p-4 border cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${ selectedCountry?.country === cap.country ? 'border-hairline bg-accent-breeze/10' : 'border-hairline bg-canvas-card hover:border-white/20' }`}
            >
              <div className="flex justify-between items-start mb-4">
                <span className="text-xl font-normal text-ink italic tracking-tighter">{cap.country}</span>
                <span className="text-[11px] text-body-mid">{cap.cyber_command}</span>
              </div>
              
              <div className="space-y-2">
                <div className="flex justify-between text-[11px]">
                  <span className="text-body-mid">Offensive</span>
                  <span className="text-accent-breeze font-normal">{Math.round(cap.offensive_capability * 100)}%</span>
                </div>
                <div className="h-1 bg-white/5 overflow-hidden">
                  <div className="h-full bg-accent-breeze" style={{ width: `${cap.offensive_capability * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Detailed Intelligence */}
        <div className="lg:col-span-2">
          {selectedCountry ? (
            <div className="h-full p-8 border border-hairline/30 bg-canvas space-y-8 relative overflow-hidden /5">
              <div className="absolute top-0 right-0 p-4 text-[120px] font-normal text-ink/5 pointer-events-none select-none italic leading-none">{selectedCountry.country}</div>
              
              <header className="relative border-b border-hairline pb-6">
                <h2 className="text-4xl font-normal text-ink italic tracking-tighter leading-none">Cyber Warfare Posture</h2>
                <div className="text-xs text-accent-breeze font-normal mt-2">UNIT: {selectedCountry.cyber_command}</div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
                <div className="space-y-6">
                  <section>
                    <h4 className="text-[11px] text-body-mid font-normal mb-3 tracking-caption-mono-sm leading-none">Known Entities / APT Groups</h4>
                    <div className="space-y-2">
                      {selectedCountry.key_units.map(unit => (
                        <div key={unit} className="flex items-center gap-3">
                          <div className="w-1.5 h-1.5 bg-accent-breeze rotate-45" />
                          <span className="text-xs text-ink/80">{unit}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[11px] text-body-mid font-normal mb-3 tracking-caption-mono-sm leading-none">Operational Specializations</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedCountry.specializations.map(spec => (
                        <span key={spec} className="px-2 py-1 bg-accent-breeze/10 border border-hairline/30 text-[11px] text-accent-breeze font-normal">{spec}</span>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-6">
                  <section className="p-4 bg-white/5 border border-hairline">
                    <h4 className="text-[11px] text-body-mid font-normal mb-4 tracking-caption-mono-sm leading-none">Strategic Metrics</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] text-ink/60">Estimated Budget</span>
                        <span className="text-lg font-normal text-ink">${selectedCountry.budget_est_billion}B</span>
                      </div>
                      <div className="flex justify-between items-baseline">
                        <span className="text-[11px] text-ink/60">Defensive Rating</span>
                        <span className="text-lg font-normal text-accent-breeze">{Math.round(selectedCountry.defensive_capability * 100)}/100</span>
                      </div>
                    </div>
                  </section>
                  
                  <div className="p-4 border border-hostile/30 bg-hostile/5 text-[11px] text-hostile leading-relaxed italic">
                    <span className="font-normal block mb-1">Electronic Intelligence Note</span>
                    Offensive capability includes zero-day stockpile depth and persistence metrics across air-gapped networks.
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-hairline">
                <div className="text-[11px] text-ink/20 italic normal-case text-right leading-none">
                  Source: Cyberspace Solarium Commission / Open Source Intel (OSINT) // Last Sync: 2024.Q2
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-hairline bg-canvas-card text-ink/20 uppercase tracking-caption-mono-sm text-xs">
              Select Combatant for Cyber Lifecycle Intelligence
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CyberThreatFrontend;
