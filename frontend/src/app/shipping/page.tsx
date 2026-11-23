'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface ShippingLane {
  id: string;
  name: string;
  route: string;
  importance: string;
  vulnerability_index: number;
  security_level: string;
  choke_point: boolean;
}

export default function ShippingPage() {
  const { data: lanes, loading, error, apiError, isDemoData } = useApiData<ShippingLane[]>('/api/shipping', []);

  return (
    <PageWrapper title="GLOBAL SHIPPING LANES" subtitle="MARITIME COMMERCE // LOGISTICS FLOW // VULNERABILITY ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-teal-400 animate-pulse font-mono py-2 uppercase text-[11px]">MAPPING_MARITIME_LOGISTICS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">LOGISTICS_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(lanes || []).map((lane) => (
            <div key={lane.id} className="hud-panel p-6 space-y-4 border border-teal-500/10 hover:border-teal-500/40 transition-all group bg-canvas">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="text-xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-teal-400 transition-colors leading-none">
                      {lane.name}
                    </h3>
                    <div className="text-[11px] text-teal-500/60 font-mono uppercase tracking-caption-mono-sm">{lane.route}</div>
                  </div>
                  <div className={`px-2 py-0.5 text-[11px] font-normal uppercase border ${ lane.security_level === 'high' ? 'border-hairline text-ink' : lane.security_level === 'contested' ? 'border-hostile/30 text-hostile' : 'border-teal-500/30 text-teal-400' }`}>
                    Security: {lane.security_level}
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-8 py-4 border-y border-hairline">
                  <div className="space-y-1">
                    <div className="text-[11px] text-ink/20 uppercase font-normal mb-1">Importance</div>
                    <div className="text-[11px] text-ink/60 font-mono italic leading-relaxed">{lane.importance}</div>
                  </div>
                  <div className="text-right space-y-1">
                     <div className="text-[11px] text-ink/20 uppercase font-normal mb-1">Vulnerability Index</div>
                     <div className={`text-xl font-normal italic ${ lane.vulnerability_index > 7 ? 'text-hostile' : lane.vulnerability_index > 4 ? 'text-accent-sunset' : 'text-ink' }`}>
                       {lane.vulnerability_index}/10
                     </div>
                  </div>
               </div>

               {lane.choke_point && (
                 <div className="flex items-center gap-2 px-2 py-1 bg-hostile/10 border border-hostile/20 text-[11px] text-hostile font-normal uppercase tracking-caption-mono-sm w-fit">
                    <span className="w-1.5 h-1.5 rounded-full bg-hostile animate-ping"></span>
                    Strategic Chokepoint Detected
                 </div>
               )}
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
