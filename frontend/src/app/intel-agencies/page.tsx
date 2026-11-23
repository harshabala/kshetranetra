'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface IntelligenceAgency {
  country_code: string;
  agency_name: string;
  type: string;
  focus_areas: string[];
  known_capabilities: string[];
  historical_successes: string[];
  historical_failures: string[];
  estimated_budget_usd: number | string;
  primary_adversaries: string[];
}

const FLAG: Record<string, string> = { USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', ISR: '🇮🇱', FRA: '🇫🇷', IND: '🇮🇳', GBR: '🇬🇧', DEU: '🇩🇪', PAK: '🇵🇰', IRN: '🇮🇷', AUS: '🇦🇺', KOR: '🇰🇷' };

export default function IntelAgenciesPage() {
  const { data: agencies, loading, error, apiError, isDemoData } = useApiData<IntelligenceAgency[]>('/api/intel-agencies', []);

  return (
    <PageWrapper title="INTELLIGENCE AGENCIES" subtitle="GLOBAL ESPIONAGE NETWORKS // COVERT ACTION // HUMAN INTELLIGENCE (HUMINT) PROFILES" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-sunset animate-pulse font-mono py-2 uppercase text-[11px]">DE-ANONYMIZING_OPERATIONAL_ASSETS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">INTEL_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 gap-6">
          {(agencies || []).map((agency, i) => (
            <div key={i} className="hud-panel p-6 border border-accent-sunset/30 bg-accent-sunset/5 hover:bg-accent-sunset/10 transition-all group">
               <div className="flex flex-col md:flex-row justify-between gap-8 mb-6">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-3">
                       <span className="text-xl">{FLAG[agency.country_code]}</span>
                       <h3 className="text-xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-sunset transition-colors">
                         {agency.agency_name}
                       </h3>
                    </div>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">
                       {agency.type} // {agency.country_code}
                    </div>
                  </div>
                  <div className="md:w-64 shrink-0 text-right space-y-1">
                     <div className="text-[11px] text-body-mid uppercase font-normal">Est. Annual Budget</div>
                     <div className="text-sm font-normal text-ink font-mono">
                        {typeof agency.estimated_budget_usd === 'number' 
                          ? `$${(agency.estimated_budget_usd / 1e9).toFixed(1)}B` 
                          : agency.estimated_budget_usd}
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-hairline pt-6">
                  <div className="space-y-4">
                     <div>
                        <h4 className="text-[11px] font-normal text-accent-sunset uppercase tracking-caption-mono-sm mb-2">Primary Focus Areas</h4>
                        <ul className="text-[11px] text-ink/60 space-y-1 font-mono italic">
                           {agency.focus_areas.map((area, ai) => (
                             <li key={ai}>— {area}</li>
                           ))}
                        </ul>
                     </div>
                     <div>
                        <h4 className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm mb-2">Historical Failures / Compromises</h4>
                        <ul className="text-[11px] text-ink/60 space-y-1 font-mono italic">
                           {agency.historical_failures.map((fail, fi) => (
                             <li key={fi}>— {fail}</li>
                           ))}
                        </ul>
                     </div>
                  </div>

                  <div className="space-y-4">
                     <div>
                        <h4 className="text-[11px] font-normal text-ink uppercase tracking-caption-mono-sm mb-2">Known Capabilities</h4>
                        <div className="flex flex-wrap gap-2">
                           {agency.known_capabilities.map((cap, ci) => (
                             <span key={ci} className="px-1.5 py-0.5 bg-white/5 border border-hairline text-[11px] text-body-mid uppercase font-mono">
                                {cap}
                             </span>
                           ))}
                        </div>
                     </div>
                     <div>
                        <h4 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm mb-2">Primary Adversaries</h4>
                        <div className="flex flex-wrap gap-2">
                           {agency.primary_adversaries.map((adv, vi) => (
                             <span key={vi} className="px-1.5 py-0.5 border border-hostile/20 text-[11px] text-hostile/60 uppercase font-mono font-normal">
                                {adv}
                             </span>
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
