'use client';

import React, { useState } from 'react';

interface TriadBranch {
  icbms?: number;
  missiles?: number;
  slbms?: number;
  submarines?: number;
  bombers?: number;
  platforms: string[];
  status?: string;
}

interface Arsenal {
  country: string;
  total_warheads: number;
  deployed: number;
  triad: {
    land: TriadBranch;
    sea: TriadBranch;
    air: TriadBranch;
  };
  doctrine: string;
  delivery_systems_modernization: number;
}

interface Props {
  arsenals: Arsenal[];
}

const NuclearTriadStatus: React.FC<Props> = ({ arsenals }) => {
  const [selectedCountry, setSelectedCountry] = useState<Arsenal | null>(null);

  const totalGlobal = arsenals.reduce((sum, a) => sum + a.total_warheads, 0);
  const totalDeployed = arsenals.reduce((sum, a) => sum + a.deployed, 0);

  return (
    <div className="space-y-8 font-mono text-sm">
      {/* Global Stockpile Tracker */}
      <div className="bg-canvas border border-hostile/30 p-6 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="text-center md:text-left">
          <div className="text-[11px] text-hostile uppercase tracking-caption-mono-sm font-normal">Global Nuclear Stockpile</div>
          <div className="text-4xl font-normal text-ink">{totalGlobal.toLocaleString()} <span className="text-lg text-body-mid font-normal">WARHEADS</span></div>
        </div>
        <div className="h-12 w-px bg-white/10 hidden md:block" />
        <div className="text-center md:text-left">
          <div className="text-[11px] text-accent-sunset uppercase tracking-caption-mono-sm font-normal">Operational / Deployed</div>
          <div className="text-4xl font-normal text-accent-sunset">{totalDeployed.toLocaleString()}</div>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 40 }).map((_, i) => (
            <div key={i} className={`w-1 h-8 ${i < (totalDeployed / totalGlobal) * 40 ? 'bg-hostile' : 'bg-white/5'}`} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Country Selector */}
        <div className="lg:col-span-1 space-y-2">
          {arsenals.map(a => (
            <div 
              key={a.country}
              role="button"
              tabIndex={0}
              aria-label={`Select ${a.country} nuclear triad`}
              onClick={() => setSelectedCountry(a)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCountry(a);
                }
              }}
              className={`p-3 border cursor-pointer transition-all flex justify-between items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${ selectedCountry?.country === a.country ? 'border-hostile bg-hostile/10' : 'border-hairline bg-canvas-card hover:bg-canvas-soft' }`}
            >
              <span className="font-normal text-ink text-base">{a.country}</span>
              <span className="text-hostile font-normal">{a.total_warheads}</span>
            </div>
          ))}
        </div>

        {/* Detail View */}
        <div className="lg:col-span-3">
          {selectedCountry ? (
            <div className="bg-canvas border border-hairline p-8 space-y-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 text-8xl font-normal text-ink/5 pointer-events-none">{selectedCountry.country}</div>
              
              <header className="flex justify-between items-end border-b border-hairline pb-6">
                <div>
                  <h2 className="text-3xl font-normal text-ink uppercase italic tracking-tighter">Strategic Force Posture</h2>
                  <div className="text-xs text-hostile font-normal mt-2 uppercase">Doctrine: {selectedCountry.doctrine}</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-body-mid uppercase">Modernization Level</div>
                  <div className="text-xl font-normal text-accent-breeze">{Math.round(selectedCountry.delivery_systems_modernization * 100)}%</div>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {['land', 'sea', 'air'].map((branch) => {
                  const data = selectedCountry.triad[branch as keyof typeof selectedCountry.triad];
                  const icon = branch === 'land' ? '◈' : branch === 'sea' ? '⚓' : '✈';
                  return (
                    <div key={branch} className="space-y-4">
                      <div className="flex items-center gap-2 text-hostile font-normal uppercase tracking-caption-mono-sm text-[11px]">
                        <span className="text-lg">{icon}</span>
                        {branch} LEG
                      </div>
                      
                      {data.status ? (
                        <div className="text-xs text-body-mid italic">{data.status}</div>
                      ) : (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-2">
                            {data.icbms && (
                              <div className="p-2 bg-canvas-card border border-hairline">
                                <div className="text-[11px] text-body-mid uppercase">ICBMs</div>
                                <div className="text-lg font-normal text-ink">{data.icbms}</div>
                              </div>
                            )}
                            {data.slbms && (
                              <div className="p-2 bg-canvas-card border border-hairline">
                                <div className="text-[11px] text-body-mid uppercase">SLBMs</div>
                                <div className="text-lg font-normal text-ink">{data.slbms}</div>
                              </div>
                            )}
                            {data.submarines && (
                              <div className="p-2 bg-canvas-card border border-hairline">
                                <div className="text-[11px] text-body-mid uppercase">SSBNs</div>
                                <div className="text-lg font-normal text-ink">{data.submarines}</div>
                              </div>
                            )}
                            {data.bombers && (
                              <div className="p-2 bg-canvas-card border border-hairline">
                                <div className="text-[11px] text-body-mid uppercase">Bombers</div>
                                <div className="text-lg font-normal text-ink">{data.bombers}</div>
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-1">
                            <div className="text-[11px] text-body-mid uppercase font-normal">Primary Platforms</div>
                            <div className="flex flex-wrap gap-1">
                              {data.platforms.map(p => (
                                <span key={p} className="px-1.5 py-0.5 bg-white/5 text-[11px] text-ink/70 border border-hairline uppercase">{p}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="p-4 bg-hostile/5 border border-hostile/40 rounded-sm text-xs text-ink/60 italic leading-relaxed">
                "Nuclear dynamics are calibrated for Mutually Assured Destruction (MAD). Any breach of NFU (No First Use) or significant deployment shift results in immediate DEFCON escalation across all coupled systems."
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-hairline bg-canvas-card text-ink/20 uppercase tracking-caption-mono-sm text-xs">
              Select Strategic Command Node for Arsenal Breakdown
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NuclearTriadStatus;
