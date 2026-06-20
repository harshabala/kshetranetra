'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_TRADE_FLOWS = [
  { item: 'Semiconductors', value: 580, source: 'Taiwan', destination: 'Global', disruption: 15 },
  { item: 'Crude Oil', value: 420, source: 'Middle East', destination: 'East Asia', disruption: 45 },
  { item: 'Natural Gas', value: 310, source: 'Russia', destination: 'Europe', disruption: 85 },
  { item: 'Rare Earth Metals', value: 120, source: 'China', destination: 'North America', disruption: 30 },
  { item: 'Agricultural Bulk', value: 240, source: 'Ukraine', destination: 'Africa', disruption: 60 },
];

export default function GlobalTradePage() {
  const { data, loading, error } = useApiData('/api/shipping', FALLBACK_TRADE_FLOWS);
  const tradeFlows = data ?? FALLBACK_TRADE_FLOWS;

  return (
    <PageWrapper title="GLOBAL TRADE DISRUPTION" subtitle="SUPPLY CHAIN VOLATILITY AND MARITIME CHOKEPOINT ANALYSIS">
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {error}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="hud-panel p-8 border border-[#ffbf00]/20">
             <h2 className="text-[#ffbf00] text-lg font-bold mb-6 uppercase tracking-widest border-l-2 border-[#ffbf00] pl-4">Maritime Chokepoints</h2>
             <div className="space-y-6">
                {[
                  { name: 'Strait of Hormuz', risk: 'CRITICAL', flow: '21M bpd' },
                  { name: 'Malacca Strait', risk: 'HIGH', flow: '16M bpd' },
                  { name: 'Suez Canal', risk: 'MEDIUM', flow: '12% Global Trade' },
                  { name: 'Panama Canal', risk: 'LOW', flow: '5% Global Trade' },
                ].map(cp => (
                  <div key={cp.name} className="flex justify-between items-center p-4 bg-white/5 rounded">
                    <div>
                      <div className="text-white text-sm font-bold">{cp.name}</div>
                      <div className="text-[10px] text-gray-500 uppercase">{cp.flow}</div>
                    </div>
                    <div className={`text-[10px] font-bold px-2 py-1 rounded ${
                      cp.risk === 'CRITICAL' ? 'bg-[#ff0040]/20 text-[#ff0040]' :
                      cp.risk === 'HIGH' ? 'bg-[#ffbf00]/20 text-[#ffbf00]' : 'bg-[#00ff41]/20 text-[#00ff41]'
                    }`}>
                      {cp.risk}
                    </div>
                  </div>
                ))}
             </div>
          </div>

          <div className="hud-panel p-8 border border-[#00e5ff]/20">
             <h2 className="text-[#00e5ff] text-lg font-bold mb-6 uppercase tracking-widest border-l-2 border-[#00e5ff] pl-4">Commodity Vulnerability</h2>
             <div className="space-y-6">
                {tradeFlows.map(flow => (
                  <div key={flow.item} className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                       <span className="text-white uppercase">{flow.item}</span>
                       <span className="text-kn-warning">{flow.disruption}% DISRUPTED</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-[#00e5ff]" style={{ width: `${flow.disruption}%` }} />
                    </div>
                  </div>
                ))}
             </div>
          </div>
        </div>

        <div className="hud-panel p-8 bg-black/40">
           <h2 className="text-white text-lg font-bold mb-6 uppercase tracking-widest border-l-2 border-[#ff0040] pl-4">Disruption Narrative</h2>
           <p className="text-gray-400 text-sm leading-7 font-mono">
              [SYSTEM INTEL] Geopolitical tensions in the {tradeFlows[1].source} have significantly impacted the flow of {tradeFlows[1].item} to {tradeFlows[1].destination}. 
              Current disruption levels in the {tradeFlows[2].item} sector ({tradeFlows[2].disruption}%) exceed historical peaks. 
              Strategic reserves for {tradeFlows[3].item} are currently at 45% capacity across NATO member states.
           </p>
        </div>
      </div>
    </PageWrapper>
  );
}
