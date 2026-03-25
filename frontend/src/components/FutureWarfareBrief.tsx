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
      <div className="flex border-b border-white/10">
        <button 
          onClick={() => setActiveTab('hypersonic')}
          className={`px-6 py-3 text-[10px] font-black tracking-[0.2em] transition-all ${
            activeTab === 'hypersonic' ? 'text-[#00e5ff] border-b-2 border-[#00e5ff] bg-[#00e5ff]/5' : 'text-white/40 hover:text-white/70'
          }`}
        >
          HYPERSONIC_GLOBAL_STRIKE
        </button>
        <button 
          onClick={() => setActiveTab('directed')}
          className={`px-6 py-3 text-[10px] font-black tracking-[0.2em] transition-all ${
            activeTab === 'directed' ? 'text-[#ffbf00] border-b-2 border-[#ffbf00] bg-[#ffbf00]/5' : 'text-white/40 hover:text-white/70'
          }`}
        >
          DIRECTED_ENERGY_DOMINANCE
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {currentAssets.map((asset, i) => (
          <div key={i} className={`p-5 border bg-[#111] space-y-4 group hover:scale-[1.02] transition-transform ${
            activeTab === 'hypersonic' ? 'border-[#00e5ff]/20' : 'border-[#ffbf00]/20'
          }`}>
            <div className="flex justify-between items-start">
              <span className="text-[10px] text-white/30 font-bold">{asset.country}</span>
              <span className={`text-[8px] px-1.5 py-0.5 border font-bold ${
                asset.status === 'Operational' ? 'text-[#00ff41] border-[#00ff41]/30' : 'text-white/40 border-white/20'
              }`}>{asset.status.toUpperCase()}</span>
            </div>
            
            <div className="space-y-1">
              <div className="text-xs text-white/40 leading-none">{asset.type}</div>
              <div className="text-xl font-black text-white italic tracking-tighter leading-none">{asset.name}</div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[9px] text-white/20 font-bold tracking-widest leading-none">KEY_CAPABILITIES</h4>
              <div className="space-y-1">
                {asset.key_capabilities.slice(0, 2).map((cap, j) => (
                  <div key={j} className="text-[10px] text-white/60 flex items-start gap-2">
                    <span className={activeTab === 'hypersonic' ? 'text-[#00e5ff]' : 'text-[#ffbf00]'}>»</span>
                    <span>{cap}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 p-4 bg-white/5 border border-white/10 flex items-center justify-between">
        <div className="text-[9px] text-white/30 italic normal-case max-w-2xl">
          Visualizing DARPA and equivalent adversarial strategic tech-shifts. Current projections suggest a complete removal of reactive defense windows by 2030 due to MACH 5+ terminal trajectories.
        </div>
        <div className={`text-[10px] font-bold px-3 py-1 border ${
          activeTab === 'hypersonic' ? 'text-[#00e5ff] border-[#00e5ff]/30' : 'text-[#ffbf00] border-[#ffbf00]/30'
        }`}>
          FUTURES_INDEX: {activeTab === 'hypersonic' ? 'TS/SCI' : 'CLASSIFIED'}
        </div>
      </div>
    </div>
  );
};

export default FutureWarfareBrief;
