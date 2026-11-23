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
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">VERIFYING_LITHOGRAPHY_NODE_STATUS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">SILICON_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(hubs || []).map((hub) => (
            <div key={hub.id} className="hud-panel p-8 border border-hairline/10 hover:border-hairline/40 transition-all bg-canvas/80 group relative overflow-hidden">
               <div className="absolute top-0 left-0 w-2 h-full bg-blue-500/20 group-hover:bg-blue-500/60 transition-colors" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="text-[11px] text-accent-breeze/40 uppercase font-normal tracking-caption-mono-sm mb-1">{hub.primary_company} // {hub.location}</div>
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                      {hub.name}
                    </h3>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{hub.specialization}</div>
                  </div>
                  <div className={`px-2 py-1 text-[11px] font-normal uppercase border ${ hub.strategic_importance === 'Critical' ? 'border-hostile/30 text-hostile' : 'border-hairline text-accent-breeze' }`}>
                    {hub.strategic_importance}
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 border-y border-hairline">
                    <div className="space-y-4">
                       <div className="space-y-1">
                          <h4 className="text-[11px] text-ink/20 uppercase font-normal">Market Dominance</h4>
                          <div className="text-xl font-normal text-ink italic">
                             {hub.global_market_share}% <span className="text-[11px] text-body-mid not-italic uppercase">Global Supply</span>
                          </div>
                          <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1">
                             <div className="h-full bg-blue-500/40 transition-all duration-1000" style={{ width: `${hub.global_market_share}%` }} />
                          </div>
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Risk Analysis</h4>
                       <div className="space-y-2">
                          {hub.vulnerabilities.map((v, vi) => (
                            <div key={vi} className="flex items-center gap-2 text-[11px] text-accent-breeze/60 font-mono italic">
                              <span className="w-1 h-1 bg-blue-500/40"></span>
                              {v}
                            </div>
                          ))}
                       </div>
                    </div>
                  </div>

                  <div className="bg-blue-500/5 p-4 border border-hairline/10 rounded relative">
                     <div className="absolute top-0 right-0 p-1">
                        <div className="text-[11px] font-normal text-accent-breeze/20 uppercase">TECH_INTEL_v3</div>
                     </div>
                     <p className="text-[11px] text-body-mid font-mono italic leading-relaxed">
                       {hub.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-blue-500/5 border border-hairline p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-normal text-accent-breeze/10 italic font-mono tracking-tighter uppercase">SIL_WAR</div>
               <div className="text-xs font-normal text-accent-breeze/60 italic font-mono tracking-tighter uppercase">LITHOGRAPHY_SHIELD</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-2">The Silicon Barrier</h4>
              <p className="text-[11px] text-body-mid leading-relaxed italic">
                Semiconductors are the 'oil' of the 21st century. Modern PGMs (Precision Guided Munitions) and sixth-gen air superiority systems are physically impossible to manufacture without stable access to advanced logic hubs in the Indo-Pacific. A disruption of just 90 days at the Hsinchu Science Park would trigger a global industrial depression and the immediate paralysis of the Western defense industrial base's surge capacity.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
