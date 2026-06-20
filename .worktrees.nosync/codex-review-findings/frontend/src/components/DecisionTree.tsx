'use client'

import React, { useState } from 'react';

interface TreeNode {
  question: string;
  options: Array<{
    label: string;
    consequence: string;
    risk: 'low' | 'medium' | 'high';
    next?: TreeNode;
    final_outcome?: string;
  }>;
}

interface Props { tree: TreeNode; }

const RISK_COLORS = {
  low: { bg: 'bg-green-900/20', border: 'border-green-700', text: 'text-green-400', badge: 'bg-green-950 text-green-400 border-green-800' },
  medium: { bg: 'bg-amber-900/20', border: 'border-amber-700', text: 'text-amber-400', badge: 'bg-amber-950 text-amber-400 border-amber-800' },
  high: { bg: 'bg-red-900/20', border: 'border-red-700', text: 'text-red-400', badge: 'bg-red-950 text-red-400 border-red-800' },
};

export const DecisionTree: React.FC<Props> = ({ tree }) => {
  const [path, setPath] = useState<Array<{ question: string; choice: string; risk: string; consequence: string }>>([]);
  const [currentNode, setCurrentNode] = useState<TreeNode>(tree);
  const [finalOutcome, setFinalOutcome] = useState<string | null>(null);

  const handleSelect = (option: typeof currentNode.options[0]) => {
    setPath(p => [...p, { question: currentNode.question, choice: option.label, risk: option.risk, consequence: option.consequence }]);
    if (option.next) {
      setCurrentNode(option.next);
    } else {
      setFinalOutcome(option.final_outcome || option.consequence);
    }
  };

  const reset = () => {
    setPath([]);
    setCurrentNode(tree);
    setFinalOutcome(null);
  };

  const cumulativeRisk = path.length === 0 ? 'N/A' :
    path.filter(p => p.risk === 'high').length >= 2 ? 'CRITICAL' :
    path.some(p => p.risk === 'high') ? 'HIGH' :
    path.some(p => p.risk === 'medium') ? 'MODERATE' : 'LOW';

  return (
    <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono">
      <div className="p-3 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between">
        <span className="text-[9px] text-slate-600 font-black uppercase tracking-widest">Strategic Decision Tree</span>
        <button onClick={reset} className="px-3 py-1 text-[8px] font-black uppercase border border-slate-700 text-slate-400 rounded hover:text-white">
          ↻ Reset
        </button>
      </div>

      <div className="p-6">
        {/* Breadcrumbs */}
        {path.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap mb-6">
            {path.map((p, i) => (
              <React.Fragment key={i}>
                <span className={`text-[7px] font-bold px-1.5 py-0.5 rounded border ${RISK_COLORS[p.risk as keyof typeof RISK_COLORS]?.badge || 'text-slate-500 border-slate-800'}`}>{p.choice}</span>
                {i < path.length - 1 && <span className="text-slate-700 text-[8px]">→</span>}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Decision Path Visualization */}
        {path.length > 0 && (
          <div className="mb-6 space-y-0">
            {path.map((p, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center shrink-0">
                  <div className={`w-3 h-3 rounded-full border-2 ${
                    p.risk === 'high' ? 'border-red-500 bg-red-950' :
                    p.risk === 'medium' ? 'border-amber-500 bg-amber-950' : 'border-green-500 bg-green-950'}`} />
                  <div className={`w-[2px] h-8 ${
                    p.risk === 'high' ? 'bg-red-800' :
                    p.risk === 'medium' ? 'bg-amber-800' : 'bg-green-800'}`} />
                </div>
                <div className="pb-2">
                  <span className="text-[7px] text-slate-600 uppercase block">{p.question}</span>
                  <span className="text-[9px] text-white font-bold block">→ {p.choice}</span>
                  <span className="text-[8px] text-slate-500 italic">{p.consequence}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Current Decision or Final Outcome */}
        {!finalOutcome ? (
          <div>
            <h3 className="text-sm font-black text-white mb-4">{currentNode.question}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {currentNode.options.map((opt, i) => {
                const rc = RISK_COLORS[opt.risk];
                return (
                  <button key={i} onClick={() => handleSelect(opt)}
                    className={`text-left p-4 ${rc.bg} border ${rc.border} rounded-lg hover:opacity-90 transition-all group`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-black text-white group-hover:text-cyan-300 transition-colors">{opt.label}</span>
                      <span className={`text-[7px] font-black uppercase px-1.5 py-0.5 border rounded ${rc.badge}`}>
                        {opt.risk} risk
                      </span>
                    </div>
                    <p className="text-[8px] text-slate-500">{opt.consequence}</p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-6 bg-slate-900/30 border border-slate-700 rounded-lg text-center">
              <span className="text-[8px] text-slate-600 font-black uppercase tracking-widest block mb-2">Strategic Path Analysis</span>
              <h3 className="text-sm font-black text-white mb-3">Final Outcome</h3>
              <p className="text-[10px] text-slate-400 leading-relaxed mb-4">{finalOutcome}</p>
              <div className="flex justify-center gap-6">
                <div>
                  <span className="text-[8px] text-slate-600 uppercase block">Decisions Made</span>
                  <span className="text-lg font-black text-white">{path.length}</span>
                </div>
                <div>
                  <span className="text-[8px] text-slate-600 uppercase block">Cumulative Risk</span>
                  <span className={`text-lg font-black ${
                    cumulativeRisk === 'CRITICAL' ? 'text-red-400' :
                    cumulativeRisk === 'HIGH' ? 'text-orange-400' :
                    cumulativeRisk === 'MODERATE' ? 'text-amber-400' : 'text-green-400'}`}>{cumulativeRisk}</span>
                </div>
                <div>
                  <span className="text-[8px] text-slate-600 uppercase block">High-Risk Choices</span>
                  <span className="text-lg font-black text-red-400">{path.filter(p => p.risk === 'high').length}</span>
                </div>
              </div>
            </div>
            <button onClick={reset} className="w-full py-2 text-[9px] font-black uppercase border border-cyan-700 text-cyan-400 rounded hover:bg-cyan-900/30">
              ↻ Try Different Path
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
