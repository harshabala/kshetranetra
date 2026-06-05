'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface RareEarthElement {
  id: string;
  name: string;
  use_case: string;
  defense_use: string;
  global_production_share: Record<string, number>;
  processing_share: Record<string, number>;
  risk_level: string;
  notes: string;
}

export default function RareEarthPage() {
  const { data: elements, loading, error, apiError, isDemoData } = useApiData<RareEarthElement[]>('/api/rare-earth', []);

  return (
    <PageWrapper title="CRITICAL MINERAL SUPPLY CHAINS" subtitle="RARE EARTH ELEMENTS // PROCESSING CONCENTRATION // STRATEGIC VULNERABILITY MAPPING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-emerald-400 animate-pulse font-mono py-2 uppercase text-[10px]">ANALYZING_METALLURGICAL_DEPENDENCIES...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">RE_SUPPLY_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {(elements || []).map((element) => (
            <div key={element.id} className="hud-panel p-8 border border-emerald-500/10 hover:border-emerald-500/40 transition-all bg-[#080d0a]/80 group">
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase group-hover:text-emerald-400 transition-colors">
                      {element.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-[0.2em]">{element.use_case}</div>
                  </div>
                  <div className={`px-2 py-1 text-[9px] font-black uppercase border ${
                    element.risk_level === 'Extreme' ? 'border-red-500/30 text-red-500 shadow-[0_0_10px_rgba(239,68,68,0.2)]' : 'border-emerald-500/30 text-emerald-400'
                  }`}>
                    {element.risk_level} RISK
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-6">
                     <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest border-b border-white/5 pb-1">Global Production</h4>
                        <div className="space-y-2">
                           {Object.entries(element.global_production_share).sort((a,b) => b[1] - a[1]).map(([cc, val]) => (
                             <div key={cc} className="flex items-center gap-3">
                                <span className="text-[10px] font-mono text-white/40 w-8">{cc}</span>
                                <div className="flex-1 h-1.5 bg-white/5 relative overflow-hidden">
                                   <div className={`absolute top-0 left-0 h-full bg-emerald-500/40 transition-all duration-1000`} style={{ width: `${val}%` }} />
                                </div>
                                <span className="text-[10px] font-black text-white italic w-8 text-right">{val}%</span>
                             </div>
                           ))}
                        </div>
                     </div>

                     <div className="space-y-3">
                        <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest border-b border-white/5 pb-1">Processing/Refining</h4>
                        <div className="space-y-2">
                           {Object.entries(element.processing_share).sort((a,b) => b[1] - a[1]).map(([cc, val]) => (
                             <div key={cc} className="flex items-center gap-3">
                                <span className="text-[10px] font-mono text-white/40 w-8">{cc}</span>
                                <div className="flex-1 h-1.5 bg-white/5 relative overflow-hidden">
                                   <div className={`absolute top-0 left-0 h-full bg-emerald-400/20 transition-all duration-1000`} style={{ width: `${val}%` }} />
                                </div>
                                <span className="text-[10px] font-black text-white italic w-8 text-right">{val}%</span>
                             </div>
                           ))}
                        </div>
                     </div>
                  </div>

                  <div className="space-y-6">
                     <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded">
                        <h4 className="text-[10px] font-black text-emerald-400/60 uppercase tracking-widest mb-2">Defense Impact</h4>
                        <p className="text-[10px] text-emerald-400/40 font-mono italic leading-relaxed">
                          {element.defense_use}
                        </p>
                     </div>
                     <div className="p-4 border border-white/5 rounded">
                        <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest mb-2">Strategic Intelligence</h4>
                        <p className="text-[10px] text-white/40 leading-relaxed italic">
                          {element.notes}
                        </p>
                     </div>
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-emerald-500/5 border border-emerald-500/20 p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-black text-emerald-500/10 italic font-mono tracking-tighter uppercase">MIN_WAR</div>
               <div className="text-xs font-black text-emerald-500/40 italic font-mono tracking-tighter uppercase">GEOPOLITICAL_EXTRACTION</div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] mb-2">The Chokepoint of the Future</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Weaponization of trade in critical minerals is the primary lever in modern 'war by other means.' While production (mining) is slowly diversifying globally, the downstream processing and refining capacity remains overwhelmingly concentrated in China. This creates a vertical monopoly where Western defense manufacturers are physically incapable of producing precision munitions or next-gen propulsion systems without Chinese precursor materials.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
