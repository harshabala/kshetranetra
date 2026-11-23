'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface ParamilitaryForce {
  id: string;
  name: string;
  country: string;
  operational_status: string;
  locations: string[];
  manpower_est: number;
  funding_source: string;
}

export default function ParamilitaryPage() {
  const { data: forces, loading, error, apiError, isDemoData } = useApiData<ParamilitaryForce[]>('/api/paramilitary', []);

  return (
    <PageWrapper title="PARAMILITARY & IRREGULAR FORCES" subtitle="PRIVATE MILITARY CORPORATIONS (PMC) // STATE-LINKED PROXIES // PRIVILEGED ASSETS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-purple-400 animate-pulse font-mono py-2 uppercase text-[11px]">INFILTRATING_CLANDESTINE_NETWORKS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">INTEL_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(forces || []).map((force) => (
            <div key={force.id} className="hud-panel p-6 border-l-4 border-l-purple-500/50 bg-canvas hover:bg-canvas-card transition-all group">
               <div className="flex justify-between items-start mb-6">
                  <div className="space-y-1">
                    <div className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">{force.country} Origin</div>
                    <h3 className="text-xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-purple-400 transition-colors leading-none">
                      {force.name}
                    </h3>
                  </div>
                  <div className={`px-2 py-0.5 text-[11px] font-normal uppercase border border-purple-500/30 text-purple-400`}>
                    {force.operational_status}
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-8 border-t border-hairline pt-6">
                  <div className="space-y-4">
                     <div>
                        <h4 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-2">Operational Theaters</h4>
                        <div className="flex flex-wrap gap-2">
                           {force.locations.map((loc, li) => (
                             <span key={li} className="px-1.5 py-0.5 bg-white/5 border border-hairline text-[11px] text-body-mid uppercase font-mono">
                                {loc}
                             </span>
                           ))}
                        </div>
                     </div>
                  </div>

                  <div className="space-y-4 text-right">
                     <div>
                        <h4 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-1">Personnel Strength</h4>
                        <div className="text-lg font-normal text-ink font-mono">
                           ~{force.manpower_est.toLocaleString()}
                        </div>
                     </div>
                     <div>
                        <h4 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-1">Funding Mechanism</h4>
                        <div className="text-[11px] text-purple-400 font-mono italic">
                           {force.funding_source}
                        </div>
                     </div>
                  </div>
               </div>

               <div className="mt-6 p-4 bg-purple-500/5 border border-purple-500/10 rounded">
                  <p className="text-[11px] text-body-mid leading-relaxed italic">
                    Note: Irregular forces provide plausible deniability for state sponsors. Tracking these assets requires continuous monitoring of financial flows and social media signals in transition zones. High risk of 'gray zone' escalation where state-linked PMCs are active.
                  </p>
               </div>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
