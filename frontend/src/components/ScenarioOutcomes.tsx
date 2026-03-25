'use client';

import React from 'react';

interface Outcome {
  path: string;
  probability: number;
  impact: string;
}

interface Scenario {
  id: string;
  name: string;
  region: string;
  description: string;
  intensity: string;
  outcomes: Outcome[];
}

interface Props {
  scenarios: Scenario[];
}

const ScenarioOutcomes: React.FC<Props> = ({ scenarios }) => {
  return (
    <div className="space-y-8 font-mono text-sm uppercase">
      <div className="flex justify-between items-center border-b border-white/10 pb-4">
        <div>
          <h3 className="text-xl font-black text-white italic tracking-tighter leading-none tracking-widest leading-none">Scenario Convergence Analysis</h3>
          <p className="text-[10px] text-white/30 mt-1 uppercase tracking-widest font-bold">Probabilistic Strategic Modeling // Monte Carlo Output</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-[#00e5ff] font-black uppercase">Engine: KshetraNetra v2</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {scenarios.map((scenario) => (
          <div key={scenario.id} className="p-6 border border-white/5 bg-[#111] space-y-6 hover:border-[#00e5ff]/20 transition-all">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <div className="text-[9px] text-[#00e5ff] font-bold leading-none">{scenario.region} // {scenario.intensity}</div>
                <div className="text-2xl font-black text-white italic tracking-tighter leading-none">{scenario.name}</div>
              </div>
            </div>

            <p className="text-[10px] text-white/40 leading-relaxed italic border-l-2 border-[#00e5ff]/30 pl-4 normal-case">
              {scenario.description}
            </p>

            <div className="space-y-4">
              <div className="text-[9px] font-bold text-white/20 tracking-widest uppercase mb-2">Projected Outcomes</div>
              <div className="space-y-3">
                {scenario.outcomes.map((outcome, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="text-white/80 font-bold">{outcome.path}</span>
                      <span className="text-[#00e5ff] font-black italic">{Math.round(outcome.probability * 100)}%</span>
                    </div>
                    <div className="h-1 w-full bg-white/5 overflow-hidden">
                      <div 
                        className="h-full bg-[#00e5ff] transition-all duration-1000"
                        style={{ width: `${outcome.probability * 100}%` }}
                      />
                    </div>
                    <div className="text-[8px] text-white/40 text-right uppercase font-bold tracking-tighter">
                      Impact Score: {outcome.impact}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ScenarioOutcomes;
