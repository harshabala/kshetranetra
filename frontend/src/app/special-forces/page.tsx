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
        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-2 uppercase text-[10px]">EXTRACTING_CLANDESTINE_PROFILES...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">CLASSIFIED_DATA_ACCESS_DENIED: {error}</div>}

        <div className="grid grid-cols-1 gap-8">
          {(units || []).map((u, i) => (
            <div key={i} className="hud-panel p-8 border-l-4 border-l-[#00ff41]/50 space-y-8 group hover:bg-white/5 transition-all">
              <div className="flex flex-col md:flex-row justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase">
                      {u.name}
                    </h3>
                    <span className="px-2 py-0.5 bg-[#00ff41]/10 border border-[#00ff41]/30 text-[10px] text-[#00ff41] font-black uppercase tracking-widest">
                       Tier 1 SMU
                    </span>
                  </div>
                  <div className="text-xs text-white/40 font-mono uppercase tracking-widest font-bold">
                    {u.country} // {u.branch} // EST. {u.established}
                  </div>
                  <div className="text-sm text-white/60 italic font-serif">
                    &quot;{u.motto}&quot;
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-8 border-l border-white/5 pl-8">
                   <div>
                      <div className="text-[8px] text-white/30 uppercase font-black mb-1">Personnel</div>
                      <div className="text-base font-black text-white">{u.personnel_est}</div>
                   </div>
                   <div>
                      <div className="text-[8px] text-white/30 uppercase font-black mb-1">Selection Rate</div>
                      <div className={`text-base font-black ${u.selection_rate_pct && u.selection_rate_pct < 10 ? 'text-red-500' : 'text-[#ffbf00]'}`}>
                        {u.selection_rate_pct ? `${u.selection_rate_pct}%` : 'CLASSIFIED'}
                      </div>
                   </div>
                   <div className="hidden md:block">
                      <div className="text-[8px] text-white/30 uppercase font-black mb-1">Primary Spec</div>
                      <div className="text-base font-black text-[#00e5ff] uppercase">{u.specializations[0]}</div>
                   </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                  <div className="text-[10px] text-white font-black uppercase tracking-[0.3em] border-b border-white/10 pb-2">Operational History</div>
                  <div className="space-y-4">
                    {u.notable_operations.map((op, oi) => (
                      <div key={oi} className="flex gap-4 group/op">
                        <div className="text-[#ffbf00] font-black font-mono text-sm pt-0.5">{op.year}</div>
                        <div>
                          <div className="text-[11px] text-white font-black uppercase group-hover/op:text-[#00ff41] transition-colors">{op.name}</div>
                          <div className="text-[9px] text-white/40 uppercase font-mono">{op.location} // <span className={op.outcome === 'Success' ? 'text-[#00ff41]' : 'text-[#ffbf00]'}>{op.outcome}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-6">
                   <div className="space-y-4">
                      <div className="text-[10px] text-white font-black uppercase tracking-[0.3em] border-b border-white/10 pb-2">Equipment Loadout</div>
                      <div className="flex flex-wrap gap-2">
                        {u.equipment.map((eq, ei) => (
                          <span key={ei} className="px-2 py-1 bg-white/5 border border-white/10 text-[9px] text-white/70 font-mono uppercase">
                             {eq}
                          </span>
                        ))}
                      </div>
                   </div>

                   <div className="space-y-4">
                      <div className="text-[10px] text-white font-black uppercase tracking-[0.3em] border-b border-white/10 pb-2">Core Competencies</div>
                      <div className="grid grid-cols-2 gap-3">
                         {u.specializations.map((spec, si) => (
                           <div key={si} className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-[#00ff41]" />
                              <div className="text-[10px] text-white/70 uppercase font-black tracking-widest">{spec}</div>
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
