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
      <div className="bg-[#0a0a0a] border border-[#ff0040]/30 p-6 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="text-center md:text-left">
          <div className="text-[10px] text-[#ff0040] uppercase tracking-[0.3em] font-bold">Global Nuclear Stockpile</div>
          <div className="text-4xl font-black text-white">{totalGlobal.toLocaleString()} <span className="text-lg text-white/40 font-normal">WARHEADS</span></div>
        </div>
        <div className="h-12 w-px bg-white/10 hidden md:block" />
        <div className="text-center md:text-left">
          <div className="text-[10px] text-[#ffbf00] uppercase tracking-[0.3em] font-bold">Operational / Deployed</div>
          <div className="text-4xl font-black text-[#ffbf00]">{totalDeployed.toLocaleString()}</div>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: 40 }).map((_, i) => (
            <div key={i} className={`w-1 h-8 ${i < (totalDeployed / totalGlobal) * 40 ? 'bg-[#ff0040]' : 'bg-white/5'}`} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Country Selector */}
        <div className="lg:col-span-1 space-y-2">
          {arsenals.map(a => (
            <div 
              key={a.country}
              onClick={() => setSelectedCountry(a)}
              className={`p-3 border cursor-pointer transition-all flex justify-between items-center ${
                selectedCountry?.country === a.country ? 'border-[#ff0040] bg-[#ff0040]/10' : 'border-white/5 bg-[#111] hover:bg-white/5'
              }`}
            >
              <span className="font-bold text-white text-base">{a.country}</span>
              <span className="text-[#ff0040] font-bold">{a.total_warheads}</span>
            </div>
          ))}
        </div>

        {/* Detail View */}
        <div className="lg:col-span-3">
          {selectedCountry ? (
            <div className="bg-[#0a0a0a] border border-white/10 p-8 space-y-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 text-8xl font-black text-white/5 pointer-events-none">{selectedCountry.country}</div>
              
              <header className="flex justify-between items-end border-b border-white/10 pb-6">
                <div>
                  <h2 className="text-3xl font-black text-white uppercase italic tracking-tighter">Strategic Force Posture</h2>
                  <div className="text-xs text-[#ff0040] font-bold mt-2 uppercase">Doctrine: {selectedCountry.doctrine}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-white/40 uppercase">Modernization Level</div>
                  <div className="text-xl font-bold text-[#00ff41]">{Math.round(selectedCountry.delivery_systems_modernization * 100)}%</div>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {['land', 'sea', 'air'].map((branch) => {
                  const data = selectedCountry.triad[branch as keyof typeof selectedCountry.triad];
                  const icon = branch === 'land' ? '◈' : branch === 'sea' ? '⚓' : '✈';
                  return (
                    <div key={branch} className="space-y-4">
                      <div className="flex items-center gap-2 text-[#ff0040] font-bold uppercase tracking-widest text-[10px]">
                        <span className="text-lg">{icon}</span>
                        {branch} LEG
                      </div>
                      
                      {data.status ? (
                        <div className="text-xs text-white/30 italic">{data.status}</div>
                      ) : (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-2">
                            {data.icbms && (
                              <div className="p-2 bg-[#111] border border-white/5">
                                <div className="text-[8px] text-white/40 uppercase">ICBMs</div>
                                <div className="text-lg font-bold text-white">{data.icbms}</div>
                              </div>
                            )}
                            {data.slbms && (
                              <div className="p-2 bg-[#111] border border-white/5">
                                <div className="text-[8px] text-white/40 uppercase">SLBMs</div>
                                <div className="text-lg font-bold text-white">{data.slbms}</div>
                              </div>
                            )}
                            {data.submarines && (
                              <div className="p-2 bg-[#111] border border-white/5">
                                <div className="text-[8px] text-white/40 uppercase">SSBNs</div>
                                <div className="text-lg font-bold text-white">{data.submarines}</div>
                              </div>
                            )}
                            {data.bombers && (
                              <div className="p-2 bg-[#111] border border-white/5">
                                <div className="text-[8px] text-white/40 uppercase">Bombers</div>
                                <div className="text-lg font-bold text-white">{data.bombers}</div>
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-1">
                            <div className="text-[9px] text-white/30 uppercase font-bold">Primary Platforms</div>
                            <div className="flex flex-wrap gap-1">
                              {data.platforms.map(p => (
                                <span key={p} className="px-1.5 py-0.5 bg-white/5 text-[9px] text-white/70 border border-white/10 uppercase">{p}</span>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="p-4 bg-[#ff0040]/5 border-l-4 border-[#ff0040] text-xs text-white/60 italic leading-relaxed">
                "Nuclear dynamics are calibrated for Mutually Assured Destruction (MAD). Any breach of NFU (No First Use) or significant deployment shift results in immediate DEFCON escalation across all coupled systems."
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-white/5 bg-[#111] text-white/20 uppercase tracking-[0.2em] text-xs">
              Select Strategic Command Node for Arsenal Breakdown
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NuclearTriadStatus;
