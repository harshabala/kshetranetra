'use client';

import React, { useState } from 'react';

interface FutureAsset {
  name: string;
  country: string;
  type: string;
  status: string;
  key_capabilities: string[];
}

interface Props {
  hypersonics: FutureAsset[];
  directedEnergy: FutureAsset[];
}

const FutureWarfareBrief: React.FC<Props> = ({ hypersonics, directedEnergy }) => {
  const [activeTab, setActiveTab] = useState<'hypersonic' | 'directed'>('hypersonic');

  const currentAssets = activeTab === 'hypersonic' ? hypersonics : directedEnergy;

  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="flex border-b border-hairline">
        <button 
          onClick={() => setActiveTab('hypersonic')}
          className={`px-6 py-3 text-[11px] font-normal tracking-caption-mono-sm transition-all ${ activeTab === 'hypersonic' ? 'text-accent-breeze border-b-2 border-hairline bg-accent-breeze/5' : 'text-body-mid hover:text-ink/70' }`}
        >
          HYPERSONIC_GLOBAL_STRIKE
        </button>
        <button 
          onClick={() => setActiveTab('directed')}
          className={`px-6 py-3 text-[11px] font-normal tracking-caption-mono-sm transition-all ${ activeTab === 'directed' ? 'text-accent-sunset border-b-2 border-hairline bg-accent-sunset/5' : 'text-body-mid hover:text-ink/70' }`}
        >
          DIRECTED_ENERGY_DOMINANCE
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {currentAssets.map((asset, i) => (
          <div key={i} className={`p-5 border bg-canvas-card space-y-4 group hover:scale-[1.02] transition-transform ${ activeTab === 'hypersonic' ? 'border-hairline/20' : 'border-hairline/20' }`}>
            <div className="flex justify-between items-start">
              <span className="text-[11px] text-body-mid font-normal">{asset.country}</span>
              <span className={`text-[11px] px-1.5 py-0.5 border font-normal ${ asset.status === 'Operational' ? 'text-accent-breeze border-hairline/30' : 'text-body-mid border-white/20' }`}>{asset.status.toUpperCase()}</span>
            </div>
            
            <div className="space-y-1">
              <div className="text-xs text-body-mid leading-none">{asset.type}</div>
              <div className="text-xl font-normal text-ink italic tracking-tighter leading-none">{asset.name}</div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] text-ink/20 font-normal tracking-caption-mono-sm leading-none">KEY_CAPABILITIES</h4>
              <div className="space-y-1">
                {asset.key_capabilities.slice(0, 2).map((cap, j) => (
                  <div key={j} className="text-[11px] text-ink/60 flex items-start gap-2">
                    <span className={activeTab === 'hypersonic' ? 'text-accent-breeze' : 'text-accent-sunset'}>»</span>
                    <span>{cap}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 p-4 bg-white/5 border border-hairline flex items-center justify-between">
        <div className="text-[11px] text-body-mid italic normal-case max-w-2xl">
          Visualizing DARPA and equivalent adversarial strategic tech-shifts. Current projections suggest a complete removal of reactive defense windows by 2030 due to MACH 5+ terminal trajectories.
        </div>
        <div className={`text-[11px] font-normal px-3 py-1 border ${ activeTab === 'hypersonic' ? 'text-accent-breeze border-hairline/30' : 'text-accent-sunset border-hairline/30' }`}>
          FUTURES_INDEX: {activeTab === 'hypersonic' ? 'TS/SCI' : 'CLASSIFIED'}
        </div>
      </div>
    </div>
  );
};

export default FutureWarfareBrief;
