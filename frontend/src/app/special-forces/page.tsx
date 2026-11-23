'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface NotableOp {
  name: string;
  year: number;
  location: string;
  outcome: string;
}

interface SOFUnit {
  name: string;
  country: string;
  branch: string;
  established: number;
  personnel_est: string;
  specializations: string[];
  notable_operations: NotableOp[];
  equipment: string[];
  motto: string;
  selection_rate_pct: number | null;
}

export default function SpecialForcesDeepPage() {
  const { data: units, loading, error, apiError, isDemoData } = useApiData<SOFUnit[]>('/api/special-forces', []);

  return (
    <PageWrapper title="ELITE SPECIAL FORCES // DEEP ANALYSIS" subtitle="SELECTION ATTRITION // EQUIPMENT FUSION // OPERATIONAL HISTORY" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">EXTRACTING_CLANDESTINE_PROFILES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">CLASSIFIED_DATA_ACCESS_DENIED: {error}</div>}

        <div className="grid grid-cols-1 gap-8">
          {(units || []).map((u, i) => (
            <div key={i} className="hud-panel p-8 border-l-4 border-l-accent-breeze/50 space-y-8 group hover:bg-canvas-soft transition-all">
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase">
                      {u.name}
                    </h3>
                    <span className="px-2 py-0.5 bg-canvas-soft border border-hairline text-[11px] text-ink font-normal uppercase tracking-caption-mono-sm">
                       Tier 1 SMU
                    </span>
                  </div>
                  <div className="text-xs text-body-mid font-mono uppercase tracking-caption-mono-sm font-normal">
                    {u.country} // {u.branch} // EST. {u.established}
                  </div>
                  <div className="text-sm text-ink/60 italic font-sans">
                    &quot;{u.motto}&quot;
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-8 border-l border-hairline pl-8">
                   <div>
                      <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Personnel</div>
                      <div className="text-base font-normal text-ink">{u.personnel_est}</div>
                   </div>
                   <div>
                      <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Selection Rate</div>
                      <div className={`text-base font-normal ${u.selection_rate_pct && u.selection_rate_pct < 10 ? 'text-hostile' : 'text-accent-sunset'}`}>
                        {u.selection_rate_pct ? `${u.selection_rate_pct}%` : 'CLASSIFIED'}
                      </div>
                   </div>
                   <div className="hidden md:block">
                      <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Primary Spec</div>
                      <div className="text-base font-normal text-accent-twilight uppercase">{u.specializations[0]}</div>
                   </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                  <div className="text-[11px] text-ink font-normal uppercase tracking-caption-mono-sm border-b border-hairline pb-2">Operational History</div>
                  <div className="space-y-4">
                    {u.notable_operations.map((op, oi) => (
                      <div key={oi} className="flex gap-4 group/op">
                        <div className="text-accent-sunset font-normal font-mono text-sm pt-0.5">{op.year}</div>
                        <div>
                          <div className="text-[11px] text-ink font-normal uppercase group-hover/op:text-ink transition-colors">{op.name}</div>
                          <div className="text-[11px] text-body-mid uppercase font-mono">{op.location} // <span className={op.outcome === 'Success' ? 'text-ink' : 'text-accent-sunset'}>{op.outcome}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                   <div className="space-y-4">
                      <div className="text-[11px] text-ink font-normal uppercase tracking-caption-mono-sm border-b border-hairline pb-2">Equipment Loadout</div>
                      <div className="flex flex-wrap gap-2">
                        {u.equipment.map((eq, ei) => (
                          <span key={ei} className="px-2 py-1 bg-white/5 border border-hairline text-[11px] text-ink/70 font-mono uppercase">
                             {eq}
                          </span>
                        ))}
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="text-[11px] text-ink font-normal uppercase tracking-caption-mono-sm border-b border-hairline pb-2">Core Competencies</div>
                      <div className="grid grid-cols-2 gap-3">
                         {u.specializations.map((spec, si) => (
                           <div key={si} className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-accent-breeze" />
                              <div className="text-[11px] text-ink/70 uppercase font-normal tracking-caption-mono-sm">{spec}</div>
                           </div>
                         ))}
                      </div>
                   </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
