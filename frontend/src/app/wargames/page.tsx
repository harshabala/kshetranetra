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
        {loading && <div className="text-[#00e5ff] animate-pulse font-mono py-2 uppercase text-xs px-1">LOADING_STRATEGIC_SCENARIOS...</div>}
        {error && <div className="text-[#ff0040] font-mono py-2 uppercase text-xs px-1">OPERATIONAL_DATA_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-20">
          {(scenarios || []).map((scenario: any) => (
            <div 
              key={scenario.id}
              className={`bg-[#111] border border-white/5 rounded-2xl p-6 hover:border-[#00e5ff]/30 transition-all cursor-pointer shadow-inner group ${expandedId === scenario.id ? 'ring-1 ring-[#00e5ff]/50 bg-[#161616]' : ''}`}
              onClick={() => setExpandedId(expandedId === scenario.id ? null : scenario.id)}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-xl font-black text-white italic tracking-tighter uppercase font-mono">{scenario.title}</h2>
                  <div className="text-[10px] text-gray-500 mt-1 font-mono uppercase tracking-widest">{scenario.subtitle} // ID: {scenario.id}</div>
                </div>
                <span className={`px-2 py-1 text-[9px] font-black rounded-lg uppercase font-mono tracking-tighter ${
                  scenario.difficulty === 'expert' ? 'bg-red-500/20 text-red-500 border border-red-500/30' :
                  scenario.difficulty === 'advanced' ? 'bg-orange-500/20 text-orange-500 border border-orange-500/30' :
                  'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30'
                }`}>
                  {scenario.difficulty}
                </span>
              </div>
              
              <p className="text-gray-400 text-sm mb-6 line-clamp-2 font-mono leading-relaxed italic">
                {scenario.background_narrative}
              </p>

              <div className="flex flex-wrap gap-2 mb-6">
                {[...(scenario.belligerents?.side_a?.countries || []), ...(scenario.belligerents?.side_b?.countries || [])].map(party => (
                  <span key={party} className="px-2 py-0.5 bg-white/5 border border-white/5 text-[10px] rounded text-gray-300 font-mono uppercase font-bold">
                    {party}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-6 text-[10px] text-gray-500 mt-auto font-mono uppercase font-black">
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00e5ff] shadow-[0_0_8px_rgba(0,229,255,0.4)]"></span>
                  {scenario.theater}
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00ff41] shadow-[0_0_8px_rgba(0,255,65,0.4)]"></span>
                  {scenario.scenario_type}
                </span>
              </div>

              {expandedId === scenario.id && (
                <div className="mt-6 pt-6 border-t border-white/5 animate-in fade-in slide-in-from-top-2 duration-300 space-y-4">
                  <div>
                    <h3 className="text-[10px] font-black text-[#00e5ff] mb-2 tracking-widest uppercase font-mono">OBJECTIVES</h3>
                    <ul className="text-[11px] text-gray-400 font-mono space-y-1">
                      {scenario.objectives?.side_a?.map((obj: string, i: number) => (
                        <li key={i}>— {obj}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-[10px] font-black text-red-500 mb-2 tracking-widest uppercase font-mono">VICTORY_CONDITIONS</h3>
                    <p className="text-[11px] text-gray-400 font-mono italic">
                      {scenario.victory_conditions?.decisive}
                    </p>
                  </div>
                  <button className="mt-4 px-4 py-3 bg-[#00e5ff]/10 hover:bg-[#00e5ff]/20 text-[#00e5ff] text-[10px] rounded-xl transition-all w-full border border-[#00e5ff]/30 font-black tracking-widest uppercase font-mono">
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
