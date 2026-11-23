'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface PNTSystem {
  id: string;
  name: string;
  country: string;
  type: string;
  jamming_resistance: string;
  status: string;
  vulnerabilities: string[];
  notes: string;
}

export default function PNTPage() {
  const { data: systems, loading, error, apiError, isDemoData } = useApiData<PNTSystem[]>('/api/pnt', []);

  return (
    <PageWrapper title="PNT RESILIENCE & GNSS" subtitle="POSITIONING // NAVIGATION // TIMING // SPECTRUM DENIAL COUNTERMEASURES" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">VERIFYING_GNSS_SIGNAL_INTEGRITY...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">PNT_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(systems || []).map((s) => (
            <div key={s.id} className="hud-panel p-6 space-y-4 border border-hairline/10 hover:border-hairline/40 transition-all group bg-canvas">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                      {s.name}
                    </h3>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm leading-none">{s.country} // {s.type}</div>
                  </div>
                  <div className={`px-2 py-0.5 text-[11px] font-normal uppercase border ${ s.status.includes('Operational') ? 'border-hairline text-ink' : 'border-hairline text-accent-breeze' }`}>
                    {s.status}
                  </div>
               </div>

               <div className="space-y-1 py-4 border-y border-hairline">
                  <div className="text-[11px] text-ink/20 uppercase font-normal mb-1">Jamming Resistance</div>
                  <div className={`text-sm font-normal italic ${s.jamming_resistance === 'High' ? 'text-ink' : 'text-accent-breeze'}`}>
                    {s.jamming_resistance}
                  </div>
               </div>

               <div className="space-y-3">
                  <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Compromise Vectors</h4>
                  <div className="space-y-2">
                     {s.vulnerabilities.map((v, vi) => (
                       <div key={vi} className="flex items-center gap-2 text-[11px] text-hostile/60 font-mono italic">
                         <span className="w-1 h-1 bg-hostile/40"></span>
                         {v}
                       </div>
                     ))}
                  </div>
               </div>

               <div className="bg-blue-500/5 p-4 rounded border border-hairline/10">
                  <p className="text-[11px] text-body-mid font-mono italic leading-relaxed">
                    {s.notes}
                  </p>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-blue-500/5 border border-hairline p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-normal text-accent-breeze/10 italic font-mono tracking-tighter uppercase">PNT_SEC</div>
               <div className="text-xs font-normal text-accent-breeze/60 italic font-mono tracking-tighter uppercase">TEMPORAL_PRECISION</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-2">The Decoupling of Navigation</h4>
              <p className="text-[11px] text-body-mid leading-relaxed italic">
                Strategic reliance on GPS has created a massive 'single point of failure' in the kill chain. Modern PNT resilience focuses on multi-constellation fusion (GPS + Galileo + NavIC) and the integration of non-satellite alternatives such as terrain-contour matching (TERCOM), celestial navigation, and quantum inertial sensors. Ensuring microsecond-level timing synchronization across distributed C2 nodes remains the primary technical hurdle in contested EW environments.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
