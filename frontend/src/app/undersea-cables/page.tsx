'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Cable {
  id: string;
  name: string;
  region: string;
  length_km: number;
  landing_points: string[];
  criticality: string;
  status: string;
  notes: string;
}

export default function UnderseaCablesPage() {
  const { data: cables, loading, error, apiError, isDemoData } = useApiData<Cable[]>('/api/undersea-cables', []);

  return (
    <PageWrapper title="UNDERSEA CABLE NETWORK" subtitle="SUBMARINE DATA BACKBONES // LANDING STATION MONITORING // SIGINT VULNERABILITIES" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">MAPPING_ABYSSAL_CONNECTIVITY...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">SUBSEA_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {(cables || []).map((cable) => (
            <div key={cable.id} className="hud-panel p-8 border border-hairline/10 hover:border-accent-breeze/40 transition-all bg-canvas/80 group relative overflow-hidden">
               <div className="absolute bottom-0 right-0 w-48 h-1 bg-accent-breeze/20 translate-y-full group-hover:translate-y-0 transition-transform duration-700" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                      {cable.name}
                    </h3>
                    <div className="text-[11px] text-accent-breeze/60 font-mono uppercase tracking-caption-mono-sm">{cable.region}</div>
                  </div>
                  <div className={`px-2 py-1 text-[11px] font-normal uppercase border ${ cable.criticality === 'Critical' ? 'border-hostile/30 text-hostile' : 'border-hairline text-accent-breeze' }`}>
                    {cable.criticality}
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 border-y border-hairline">
                    <div className="space-y-3">
                       <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Topology</h4>
                       <div className="text-xl font-normal text-ink italic">{cable.length_km.toLocaleString()} <span className="text-[11px] text-body-mid not-italic">KM</span></div>
                       <div className="space-y-1">
                          <div className="text-[11px] text-ink/20 uppercase font-normal">Landing Nodes</div>
                          <div className="flex flex-wrap gap-2 pt-1">
                             {cable.landing_points.map((pt, pi) => (
                               <span key={pi} className="px-1.5 py-0.5 bg-white/5 border border-hairline text-[11px] text-body-mid uppercase font-mono">
                                 {pt}
                               </span>
                             ))}
                          </div>
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Integrity</h4>
                       <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${cable.status === 'Operational' ? 'bg-accent-breeze' : 'bg-accent-sunset'} animate-pulse`}></span>
                          <span className="text-xs font-normal text-ink italic uppercase tracking-caption-mono-sm">{cable.status}</span>
                       </div>
                    </div>
                  </div>

                  <div className="bg-accent-breeze/5 p-4 border border-hairline/10">
                     <p className="text-[11px] text-body-mid font-mono italic leading-relaxed">
                       {cable.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>
        
        <div className="bg-accent-breeze/5 border border-hairline p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2">
               <div className="text-[11px] font-normal text-accent-breeze/20">ABYSSAL_MAP_v4.2</div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-normal text-accent-breeze/20 italic font-mono tracking-tighter">97%_TRAFFIC</div>
               <div className="text-xs font-normal text-accent-breeze/60 italic font-mono tracking-tighter uppercase whitespace-pre">CABLES vs SATELLITES</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-2">The Dark Fiber Frontier</h4>
              <p className="text-[11px] text-body-mid leading-relaxed italic">
                Contrary to public perception, 97% of trans-oceanic data is carried via subsea fiber-optic cables, not satellites. These represent the most significant physical vulnerability in the global information architecture. Hybrid warfare tactics involving unidentified submersibles (SVP) targeting remote cable segments can achieve total informational isolation of entire regions without kinetic escalation.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
