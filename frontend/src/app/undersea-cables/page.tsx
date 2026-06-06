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
        {loading && <div className="text-cyan-400 animate-pulse font-mono py-2 uppercase text-[10px]">MAPPING_ABYSSAL_CONNECTIVITY...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">SUBSEA_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {(cables || []).map((cable) => (
            <div key={cable.id} className="hud-panel p-8 border border-cyan-500/10 hover:border-cyan-500/40 transition-all bg-[#080a0a]/80 group relative overflow-hidden">
               <div className="absolute bottom-0 right-0 w-48 h-1 bg-cyan-500/20 translate-y-full group-hover:translate-y-0 transition-transform duration-700" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase group-hover:text-cyan-400 transition-colors">
                      {cable.name}
                    </h3>
                    <div className="text-[10px] text-cyan-500/60 font-mono uppercase tracking-[0.2em]">{cable.region}</div>
                  </div>
                  <div className={`px-2 py-1 text-[9px] font-black uppercase border ${
                    cable.criticality === 'Critical' ? 'border-red-500/30 text-red-500' : 'border-cyan-500/30 text-cyan-400'
                  }`}>
                    {cable.criticality}
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 border-y border-white/5">
                    <div className="space-y-3">
                       <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest">Topology</h4>
                       <div className="text-xl font-black text-white italic">{cable.length_km.toLocaleString()} <span className="text-[10px] text-white/40 not-italic">KM</span></div>
                       <div className="space-y-1">
                          <div className="text-[8px] text-white/20 uppercase font-black">Landing Nodes</div>
                          <div className="flex flex-wrap gap-2 pt-1">
                             {cable.landing_points.map((pt, pi) => (
                               <span key={pi} className="px-1.5 py-0.5 bg-white/5 border border-white/10 text-[8px] text-white/50 uppercase font-mono">
                                 {pt}
                               </span>
                             ))}
                          </div>
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest">Integrity</h4>
                       <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${cable.status === 'Operational' ? 'bg-hud-green' : 'bg-orange-500'} animate-pulse`}></span>
                          <span className="text-xs font-black text-white italic uppercase tracking-widest">{cable.status}</span>
                       </div>
                    </div>
                  </div>

                  <div className="bg-cyan-500/5 p-4 border border-cyan-500/10">
                     <p className="text-[10px] text-white/40 font-mono italic leading-relaxed">
                       {cable.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>
        
        <div className="bg-cyan-500/5 border border-cyan-500/20 p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2">
               <div className="text-[8px] font-black text-cyan-500/20">ABYSSAL_MAP_v4.2</div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-black text-cyan-500/20 italic font-mono tracking-tighter">97%_TRAFFIC</div>
               <div className="text-xs font-black text-cyan-500/60 italic font-mono tracking-tighter uppercase whitespace-pre">CABLES vs SATELLITES</div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.2em] mb-2">The Dark Fiber Frontier</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Contrary to public perception, 97% of trans-oceanic data is carried via subsea fiber-optic cables, not satellites. These represent the most significant physical vulnerability in the global information architecture. Hybrid warfare tactics involving unidentified submersibles (SVP) targeting remote cable segments can achieve total informational isolation of entire regions without kinetic escalation.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
