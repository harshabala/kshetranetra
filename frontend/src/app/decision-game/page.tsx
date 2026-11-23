'use client';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';
import { DecisionTree } from '@/components/DecisionTree';

const FALLBACK_TREES = [
  {
    "id": "taiwan_crisis",
    "title": "Taiwan Crisis Response",
    "context": "Intelligence reports confirm PLA Eastern Theater Command is conducting live-fire exercises within 50km of Taiwan. US 7th Fleet on heightened alert. TSMC semiconductor supply at risk.",
    "tree": { "question": "China announces large-scale military exercises encircling Taiwan. PLA Navy deploys 3 carrier groups. Your move as Commander, US Indo-Pacific Command?", "options": [] }
  }
];

const SCENARIO_ICONS: Record<string, string> = {
  taiwan_crisis: '🇹🇼',
  kashmir_escalation: '🏔️',
  arctic_dispute: '🧊'
};

const SCENARIO_COLORS: Record<string, { border: string; bg: string; text: string }> = {
  taiwan_crisis: { border: 'border-accent-twilight/30', bg: 'bg-accent-twilight/5', text: 'text-accent-twilight' },
  kashmir_escalation: { border: 'border-accent-sunset/30', bg: 'bg-canvas-soft', text: 'text-accent-sunset' },
  arctic_dispute: { border: 'border-[#0088ff]/30', bg: 'bg-accent-breeze/5', text: 'text-accent-breeze' }
};

export default function DecisionGamePage() {
  const { data: treesData, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/decision-game', FALLBACK_TREES);
  const [activeTree, setActiveTree] = useState<any>(null);

  const scenarios = treesData || FALLBACK_TREES;

  return (
    <PageWrapper title="STRATEGIC DECISION GAME" subtitle="GEOPOLITICAL CRISIS SIMULATION & BRANCHING ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 font-mono">
        {loading && <div className="text-purple-500 animate-pulse font-mono py-2 uppercase text-[11px]">RECOVERY_OF_CLASSIFIED_SCENARIOS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">DATA_DECRYPTION_ERROR: {error}</div>}

        {!activeTree ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {scenarios.map((scenario: any) => {
              const colors = SCENARIO_COLORS[scenario.id] || { border: 'border-hairline', bg: 'bg-white/5', text: 'text-ink' };
              return (
                <button 
                  key={scenario.id} 
                  onClick={() => setActiveTree(scenario)}
                  className={`text-left p-6 bg-canvas-soft/40 border ${colors.border} rounded-sm hover:border-white/30 transition-all group relative overflow-hidden`}
                >
                  <div className={`absolute top-0 right-0 p-4 text-4xl opacity-10 group-hover:opacity-20 transition-opacity`}>
                    {SCENARIO_ICONS[scenario.id] || '🎯'}
                  </div>
                  <h3 className={`text-sm font-normal ${colors.text} uppercase mb-2 tracking-tighter`}>{scenario.title}</h3>
                  <p className="text-[11px] text-body-mid leading-relaxed mb-6 italic">{scenario.context}</p>
                  <div className={`text-[11px] font-normal ${colors.text} uppercase tracking-caption-mono-sm flex items-center gap-2`}>
                    Initialize Scenario <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="animate-in fade-in duration-500">
            <button 
              onClick={() => setActiveTree(null)}
              className="mb-8 px-4 py-2 text-[11px] font-normal uppercase border border-hairline text-body-mid rounded hover:text-ink hover:border-white/30 transition-colors"
            >
              ← Terminate Session / Return to Catalog
            </button>

            <div className="mb-8 p-6 bg-canvas-soft border border-accent-sunset/20 rounded-sm relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 text-8xl font-normal text-accent-sunset/5 pointer-events-none italic uppercase">context</div>
              <div className="flex items-center gap-4 mb-3 relative z-10">
                <span className="text-4xl">{SCENARIO_ICONS[activeTree.id] || '🎯'}</span>
                <div>
                  <h3 className="text-lg font-normal text-ink uppercase tracking-tighter italic">{activeTree.title}</h3>
                  <div className="text-[11px] text-accent-sunset font-normal tracking-caption-mono-sm uppercase">Theater Intelligence Briefing</div>
                </div>
              </div>
              <p className="text-[11px] text-ink/60 leading-relaxed italic relative z-10 max-w-4xl">{activeTree.context}</p>
            </div>

            <div className="hud-panel p-8 bg-canvas-soft/60 border border-hairline">
              <DecisionTree tree={activeTree.tree} />
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
