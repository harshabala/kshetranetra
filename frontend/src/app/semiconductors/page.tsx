'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface SemiconductorHub {
  id: string;
  name: string;
  location: string;
  primary_company: string;
  specialization: string;
  global_market_share: number;
  strategic_importance: string;
  vulnerabilities: string[];
  notes: string;
}

export default function SemiconductorsPage() {
  const { data: hubs, loading, error, apiError, isDemoData } = useApiData<SemiconductorHub[]>('/api/semiconductors', []);

  return (
    <PageWrapper title="GLOBAL SEMICONDUCTOR HUBS" subtitle="SILICON CHOKEPOINTS // ADVANCED FOUNDRY MONITORING // SUPPLY CHAIN GEOPOLITICS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-blue-400 animate-pulse font-mono py-2 uppercase text-[10px]">VERIFYING_LITHOGRAPHY_NODE_STATUS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">SILICON_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(hubs || []).map((hub) => (
            <div key={hub.id} className="hud-panel p-8 border border-blue-500/10 hover:border-blue-500/40 transition-all bg-[#080a0d]/80 group relative overflow-hidden">
               <div className="absolute top-0 left-0 w-2 h-full bg-blue-500/20 group-hover:bg-blue-500/60 transition-colors" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="text-[8px] text-blue-500/40 uppercase font-black tracking-widest mb-1">{hub.primary_company} // {hub.location}</div>
                    <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase group-hover:text-blue-400 transition-colors">
                      {hub.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-[0.2em]">{hub.specialization}</div>
                  </div>
                  <div className={`px-2 py-1 text-[9px] font-black uppercase border ${
                    hub.strategic_importance === 'Critical' ? 'border-red-500/30 text-red-500' : 'border-blue-500/30 text-blue-400'
                  }`}>
                    {hub.strategic_importance}
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 border-y border-white/5">
                    <div className="space-y-4">
                       <div className="space-y-1">
                          <h4 className="text-[8px] text-white/20 uppercase font-black">Market Dominance</h4>
                          <div className="text-xl font-black text-white italic">
                             {hub.global_market_share}% <span className="text-[10px] text-white/40 not-italic uppercase">Global Supply</span>
                          </div>
                          <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
                             <div className="h-full bg-blue-500/40 transition-all duration-1000" style={{ width: `${hub.global_market_share}%` }} />
                          </div>
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest">Risk Analysis</h4>
                       <div className="space-y-2">
                          {hub.vulnerabilities.map((v, vi) => (
                            <div key={vi} className="flex items-center gap-2 text-[10px] text-blue-400/60 font-mono italic">
                              <span className="w-1 h-1 bg-blue-500/40"></span>
                              {v}
                            </div>
                          ))}
                       </div>
                    </div>
                  </div>

                  <div className="bg-blue-500/5 p-4 border border-blue-500/10 rounded relative">
                     <div className="absolute top-0 right-0 p-1">
                        <div className="text-[6px] font-black text-blue-500/20 uppercase">TECH_INTEL_v3</div>
                     </div>
                     <p className="text-[10px] text-white/50 font-mono italic leading-relaxed">
                       {hub.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-blue-500/5 border border-blue-500/20 p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-black text-blue-500/10 italic font-mono tracking-tighter uppercase">SIL_WAR</div>
               <div className="text-xs font-black text-blue-400/60 italic font-mono tracking-tighter uppercase">LITHOGRAPHY_SHIELD</div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2">The Silicon Barrier</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Semiconductors are the 'oil' of the 21st century. Modern PGMs (Precision Guided Munitions) and sixth-gen air superiority systems are physically impossible to manufacture without stable access to advanced logic hubs in the Indo-Pacific. A disruption of just 90 days at the Hsinchu Science Park would trigger a global industrial depression and the immediate paralysis of the Western defense industrial base's surge capacity.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
