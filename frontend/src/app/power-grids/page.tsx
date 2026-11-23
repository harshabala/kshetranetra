'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface PowerGrid {
  id: string;
  name: string;
  region: string;
  type: string;
  interconnections: number;
  resilience_index: number;
  status: string;
  vulnerabilities: string[];
  notes: string;
}

export default function PowerGridsPage() {
  const { data: grids, loading, error, apiError, isDemoData } = useApiData<PowerGrid[]>('/api/power-grids', []);

  return (
    <PageWrapper title="GLOBAL POWER GRID MONITOR" subtitle="ELECTRICAL RESILIENCE // INTERCONNECTOR STABILITY // GRID WARFARE VULNERABILITY" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-sunset-soft animate-pulse font-mono py-2 uppercase text-[11px]">MONITORING_FREQUENCY_SYNCHRONIZATION...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">GRID_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(grids || []).map((grid) => (
            <div key={grid.id} className="hud-panel p-8 border border-accent-sunset/10 hover:border-accent-sunset/40 transition-all bg-canvas/80 group relative">
               <div className="absolute top-4 right-4 flex gap-1">
                  {[1, 2, 3].map(i => (
                    <div key={i} className={`w-1 h-3 ${grid.status === 'Operational' ? 'bg-accent-breeze/40' : 'bg-hostile/40'} animate-pulse`} style={{ animationDelay: `${i * 0.2}s` }} />
                  ))}
               </div>
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="text-[11px] text-accent-sunset-soft/40 uppercase font-normal tracking-caption-mono-sm mb-1">{grid.type}</div>
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-sunset-soft transition-colors">
                      {grid.name}
                    </h3>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{grid.region}</div>
                  </div>
                  <div className="text-right">
                     <div className="text-[11px] text-ink/20 uppercase font-normal mb-1">Resilience Index</div>
                     <div className={`text-xl font-normal italic ${ grid.resilience_index > 8 ? 'text-ink' : grid.resilience_index > 5 ? 'text-accent-sunset-soft' : 'text-hostile' }`}>
                       {grid.resilience_index}/10
                     </div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-4 border-y border-hairline">
                    <div className="space-y-4">
                       <div className="space-y-1">
                          <h4 className="text-[11px] text-ink/20 uppercase font-normal">Interconnections</h4>
                          <div className="text-xl font-normal text-ink italic">{grid.interconnections} <span className="text-[11px] text-body-mid not-italic">NODES</span></div>
                       </div>
                       <div className="space-y-1">
                          <h4 className="text-[11px] text-ink/20 uppercase font-normal">Link State</h4>
                          <div className="flex items-center gap-2">
                             <span className={`w-2 h-2 rounded-full ${grid.status === 'Operational' ? 'bg-accent-breeze' : 'bg-accent-sunset'} animate-pulse`}></span>
                             <span className="text-xs font-normal text-ink italic uppercase tracking-caption-mono-sm">{grid.status}</span>
                          </div>
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Target Vectors</h4>
                       <div className="space-y-2">
                          {grid.vulnerabilities.map((v, vi) => (
                            <div key={vi} className="flex items-center gap-2 text-[11px] text-hostile/60 font-mono italic">
                              <span className="w-1 h-1 bg-hostile/40"></span>
                              {v}
                            </div>
                          ))}
                       </div>
                    </div>
                  </div>

                  <div className="bg-accent-sunset/5 p-4 border border-accent-sunset/10 rounded">
                     <p className="text-[11px] text-body-mid font-mono italic leading-relaxed">
                       {grid.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-accent-sunset/5 border border-accent-sunset/20 p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-normal text-accent-sunset-soft/10 italic font-mono tracking-tighter uppercase">GRID_SEC</div>
               <div className="text-xs font-normal text-accent-sunset-soft/40 italic font-mono tracking-tighter uppercase">ELECTRICAL_SYMMETRY</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-sunset-soft uppercase tracking-caption-mono-sm mb-2">Total System Resilience</h4>
              <p className="text-[11px] text-body-mid leading-relaxed italic">
                Electrical grids are the foundation of modern multi-domain resilience. Transitioning from synchronous to distributed renewable architectures increases individual node resilience but introduces complex stability and frequency management challenges. Cascading failures triggered by SCADA-level cyber attacks or kinetic strikes on high-voltage transformers remain the most likely path to societal-level paralysis.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
