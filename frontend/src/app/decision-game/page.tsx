'use client'

import React, { useState } from 'react';
import { DecisionTree } from '@/components/DecisionTree';

import treesData from '../../../../backend/app/seed/decision_trees.json';

const SCENARIO_ICONS: Record<string, string> = {
  taiwan_crisis: '🇹🇼',
  kashmir_escalation: '🏔️',
  arctic_dispute: '🧊'
};

const SCENARIO_COLORS: Record<string, { border: string; bg: string; text: string }> = {
  taiwan_crisis: { border: 'border-cyan-800', bg: 'bg-cyan-950/10', text: 'text-cyan-400' },
  kashmir_escalation: { border: 'border-amber-800', bg: 'bg-amber-950/10', text: 'text-amber-400' },
  arctic_dispute: { border: 'border-indigo-800', bg: 'bg-indigo-950/10', text: 'text-indigo-400' }
};

export default function DecisionGamePage() {
  const [activeTree, setActiveTree] = useState<any>(null);

  return (
    <div className="min-h-screen bg-[#050508] p-8 font-mono">
      <div className="border-b border-slate-800 pb-6 mb-6">
        <div className="text-purple-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Strategic Analysis</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Strategic Decision Game</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Navigate complex geopolitical crises through branching decision trees. Every choice has consequences.</p>
      </div>

      {!activeTree ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {treesData.map((scenario: any) => {
            const colors = SCENARIO_COLORS[scenario.id] || { border: 'border-slate-800', bg: '', text: 'text-white' };
            return (
              <button key={scenario.id} onClick={() => setActiveTree(scenario)}
                className={`text-left p-6 bg-[#0A0A0F] border ${colors.border} rounded-lg hover:opacity-90 transition-all group`}>
                <span className="text-3xl block mb-3">{SCENARIO_ICONS[scenario.id] || '🎯'}</span>
                <h3 className={`text-sm font-black ${colors.text} uppercase mb-2`}>{scenario.title}</h3>
                <p className="text-[9px] text-slate-500 leading-relaxed mb-4">{scenario.context}</p>
                <div className={`text-[8px] font-black ${colors.text} uppercase tracking-widest`}>
                  Start Scenario →
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div>
          <button onClick={() => setActiveTree(null)}
            className="mb-4 px-4 py-2 text-[9px] font-black uppercase border border-slate-700 text-slate-400 rounded hover:text-white">
            ← Back to Scenarios
          </button>

          {/* Context Banner */}
          <div className="mb-4 p-4 bg-slate-900/30 border border-slate-800 rounded-lg">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-xl">{SCENARIO_ICONS[activeTree.id] || '🎯'}</span>
              <h3 className="text-sm font-black text-white uppercase">{activeTree.title}</h3>
            </div>
            <p className="text-[9px] text-slate-500">{activeTree.context}</p>
          </div>

          <DecisionTree tree={activeTree.tree} />
        </div>
      )}
    </div>
  );
}
