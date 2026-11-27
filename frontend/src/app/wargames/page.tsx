'use client';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface WargameScenario {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  involved_parties: string[];
  terrain_type: string;
  estimated_duration: string;
  details: string;
}

export default function WargamesPage() {
  const { data: scenarios, loading, error, apiError, isDemoData } = useApiData<WargameScenario[]>('/api/wargames', []);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <PageWrapper title="WARGAME SCENARIOS" subtitle="OPERATIONAL DATA LOADING // STRATEGIC PARAMETERS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs px-1">LOADING_STRATEGIC_SCENARIOS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">OPERATIONAL_DATA_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
          {(scenarios || []).map((scenario: any) => (
            <div 
              key={scenario.id}
              role="button"
              tabIndex={0}
              aria-expanded={expandedId === scenario.id}
              aria-label={`Select scenario ${scenario.title}`}
              className={`bg-canvas-card border border-hairline rounded-sm p-6 hover:border-accent-twilight/30 transition-all duration-200 cursor-pointer group active:scale-[0.99] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${expandedId === scenario.id ? 'ring-1 ring-accent-twilight/50 bg-canvas-card' : ''}`}
              onClick={() => setExpandedId(expandedId === scenario.id ? null : scenario.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpandedId(expandedId === scenario.id ? null : scenario.id);
                }
              }}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-normal text-ink italic tracking-tighter uppercase font-mono">{scenario.title}</h2>
                  <div className="text-[11px] text-body-mid mt-1 font-mono uppercase tracking-caption-mono-sm">{scenario.subtitle} // ID: {scenario.id}</div>
                </div>
                <span className={`px-2 py-1 text-[11px] font-normal rounded-sm uppercase font-mono tracking-tighter ${ scenario.difficulty === 'expert' ? 'bg-hostile/20 text-hostile border border-hostile/30' : scenario.difficulty === 'advanced' ? 'bg-accent-sunset/20 text-accent-sunset border border-accent-sunset/30' : 'bg-accent-sunset/20 text-accent-sunset-soft border border-hairline' }`}>
                  {scenario.difficulty}
                </span>
              </div>
              
              <p className="text-body text-sm mb-6 line-clamp-2 font-mono leading-relaxed italic">
                {scenario.background_narrative}
              </p>

              <div className="flex flex-wrap gap-2 mb-6">
                {[...(scenario.belligerents?.side_a?.countries || []), ...(scenario.belligerents?.side_b?.countries || [])].map(party => (
                  <span key={party} className="px-2 py-0.5 bg-white/5 border border-hairline text-[11px] rounded text-body font-mono uppercase font-normal">
                    {party}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-6 text-[11px] text-body-mid mt-auto font-mono uppercase font-normal">
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-twilight"></span>
                  {scenario.theater}
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent-breeze"></span>
                  {scenario.scenario_type}
                </span>
              </div>

              {expandedId === scenario.id && (
                <div className="mt-6 pt-6 border-t border-hairline animate-in fade-in slide-in-from-top-2 duration-200 space-y-4 motion-reduce:animate-none">
                  <div>
                    <h3 className="text-[11px] font-normal text-accent-twilight mb-2 tracking-caption-mono-sm uppercase font-mono">OBJECTIVES</h3>
                    <ul className="text-[11px] text-body font-mono space-y-1">
                      {scenario.objectives?.side_a?.map((obj: string, i: number) => (
                        <li key={i}>— {obj}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-[11px] font-normal text-hostile mb-2 tracking-caption-mono-sm uppercase font-mono">VICTORY_CONDITIONS</h3>
                    <p className="text-[11px] text-body font-mono italic">
                      {scenario.victory_conditions?.decisive}
                    </p>
                  </div>
                  <button className="mt-4 px-4 py-3 bg-accent-twilight/10 hover:bg-accent-twilight/20 active:scale-[0.98] text-accent-twilight text-[11px] rounded-sm transition-all duration-150 w-full border border-accent-twilight/30 font-normal tracking-caption-mono-sm uppercase font-mono motion-reduce:transform-none">
                    INITIALIZE_SIMULATION_ENGINE
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
