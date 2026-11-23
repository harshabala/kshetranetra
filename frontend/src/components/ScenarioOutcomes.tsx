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
      <div className="flex justify-between items-center border-b border-hairline pb-4">
        <div>
          <h3 className="text-xl font-normal text-ink italic tracking-tighter leading-none tracking-caption-mono-sm leading-none">Scenario Convergence Analysis</h3>
          <p className="text-[11px] text-body-mid mt-1 uppercase tracking-caption-mono-sm font-normal">Probabilistic Strategic Modeling // Monte Carlo Output</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-accent-breeze font-normal uppercase">Engine: KshetraNetra v2</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {scenarios.map((scenario) => (
          <div key={scenario.id} className="p-6 border border-hairline bg-canvas-card space-y-6 hover:border-hairline/20 transition-all">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <div className="text-[11px] text-accent-breeze font-normal leading-none">{scenario.region} // {scenario.intensity}</div>
                <div className="text-2xl font-normal text-ink italic tracking-tighter leading-none">{scenario.name}</div>
              </div>
            </div>

            <p className="text-[11px] text-body-mid leading-relaxed italic border-l-2 border-hairline/30 pl-4 normal-case">
              {scenario.description}
            </p>

            <div className="space-y-4">
              <div className="text-[11px] font-normal text-ink/20 tracking-caption-mono-sm uppercase mb-2">Projected Outcomes</div>
              <div className="space-y-3">
                {scenario.outcomes.map((outcome, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-ink/80 font-normal">{outcome.path}</span>
                      <span className="text-accent-breeze font-normal italic">{Math.round(outcome.probability * 100)}%</span>
                    </div>
                    <div className="h-1 w-full bg-white/5 overflow-hidden">
                      <div 
                        className="h-full bg-accent-breeze transition-all duration-1000"
                        style={{ width: `${outcome.probability * 100}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-body-mid text-right uppercase font-normal tracking-tighter">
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
