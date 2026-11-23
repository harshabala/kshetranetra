'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Infrastructure {
  name: string;
  type: string;
  region: string;
  status: string;
  criticality: string;
  security_level: string;
  operators: string[];
  notes: string;
}

export default function InfrastructurePage() {
  const { data: infrastructure, loading, error, apiError, isDemoData } = useApiData<Infrastructure[]>('/api/infrastructure', []);

  return (
    <PageWrapper title="GLOBAL CRITICAL INFRASTRUCTURE" subtitle="PIPELINES // SUBSEA CABLES // POWER GRIDS // TACTICAL VULNERABILITIES" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-sunset animate-pulse font-mono py-2 uppercase text-[11px]">MAPPING_CRITICAL_NODES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">INFRA_UPLINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(infrastructure || []).map((item, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-hairline hover:border-accent-sunset/30 transition-all group">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-sunset transition-colors">
                    {item.name}
                  </h3>
                  <div className="text-[11px] text-body-mid font-mono uppercase">
                    {item.region} // {item.type}
                  </div>
                </div>
                <span className={`px-2 py-0.5 border text-[11px] font-normal uppercase tracking-caption-mono-sm ${ item.status === 'Operational' ? 'border-hairline text-ink' : 'border-hostile/30 text-hostile' }`}>
                  {item.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 py-3 border-y border-hairline">
                 <div>
                    <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Criticality</div>
                    <div className="text-[11px] font-normal text-ink uppercase">{item.criticality}</div>
                 </div>
                 <div>
                    <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Security Level</div>
                    <div className="text-[11px] font-normal text-accent-sunset uppercase">{item.security_level}</div>
                 </div>
              </div>

              <p className="text-[11px] text-ink/60 leading-relaxed italic">
                {item.notes}
              </p>

              <div className="space-y-1">
                 <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Operators</div>
                 <div className="flex flex-wrap gap-2">
                    {item.operators.map((op, oi) => (
                      <span key={oi} className="px-2 py-0.5 bg-white/5 border border-hairline text-[11px] text-body-mid uppercase font-mono">
                        {op}
                      </span>
                    ))}
                 </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-canvas-soft border border-accent-sunset/20 p-6 rounded-sm flex gap-6 items-center">
            <div className="w-12 h-12 border border-accent-sunset/20 flex items-center justify-center shrink-0">
               <div className="w-8 h-8 border border-white/25 rotate-45 animate-spin [animation-duration:5s]" />
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-sunset uppercase tracking-caption-mono-sm mb-1">Infrastructure Attrition Analysis</h4>
              <p className="text-[11px] text-accent-sunset/70 leading-relaxed italic">
                Strategic infrastructure serves as the central nervous system of global commerce and energy. In peer conflict, these nodes are primary targets for hybrid warfare, aimed at inducing economic paralysis and social unrest without necessarily crossing the threshold of large-scale kinetic combat. Protection and redundancy of subsea data links and energy corridors are paramount for national survival.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
