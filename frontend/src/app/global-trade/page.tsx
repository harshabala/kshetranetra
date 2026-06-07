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
  const { data: TRADE_FLOWS, loading, error, apiError, isDemoData } = useApiData('/api/shipping', FALLBACK_TRADE_FLOWS);
  const flows = TRADE_FLOWS ?? FALLBACK_TRADE_FLOWS;

  return (
    <PageWrapper title="GLOBAL TRADE DISRUPTION" subtitle="SUPPLY CHAIN VOLATILITY AND MARITIME CHOKEPOINT ANALYSIS" isDemoData={isDemoData} error={apiError} loading={loading}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="hud-panel p-8 border border-accent-sunset/20">
             <h2 className="text-accent-sunset text-lg font-normal mb-6 uppercase tracking-caption-mono-sm border-l-2 border-accent-sunset pl-4">Maritime Chokepoints</h2>
             <div className="space-y-6">
                {[
                  { name: 'Strait of Hormuz', risk: 'CRITICAL', flow: '21M bpd' },
                  { name: 'Malacca Strait', risk: 'HIGH', flow: '16M bpd' },
                  { name: 'Suez Canal', risk: 'MEDIUM', flow: '12% Global Trade' },
                  { name: 'Panama Canal', risk: 'LOW', flow: '5% Global Trade' },
                ].map(cp => (
                  <div key={cp.name} className="flex justify-between items-center p-4 bg-white/5 rounded">
                    <div>
                      <div className="text-ink text-sm font-normal">{cp.name}</div>
                      <div className="text-[10px] text-body-mid uppercase">{cp.flow}</div>
                    </div>
                    <div className={`text-[10px] font-normal px-2 py-1 rounded ${ cp.risk === 'CRITICAL' ? 'bg-hostile/20 text-hostile' : cp.risk === 'HIGH' ? 'bg-accent-sunset/20 text-accent-sunset' : 'bg-accent-breeze/20 text-ink' }`}>
                      {cp.risk}
                    </div>
                  </div>
                ))}
             </div>
          </div>

          <div className="hud-panel p-8 border border-accent-twilight/20">
             <h2 className="text-accent-twilight text-lg font-normal mb-6 uppercase tracking-caption-mono-sm border-l-2 border-accent-twilight pl-4">Commodity Vulnerability</h2>
             <div className="space-y-6">
                {flows.map(flow => (
                  <div key={flow.item} className="space-y-2">
                    <div className="flex justify-between text-xs font-mono">
                       <span className="text-ink uppercase">{flow.item}</span>
                       <span className="text-kn-warning">{flow.disruption}% DISRUPTED</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-accent-twilight" style={{ width: `${flow.disruption}%` }} />
                    </div>
                  </div>
                ))}
             </div>
          </div>
        </div>

        <div className="hud-panel p-8 bg-canvas-soft/40">
           <h2 className="text-ink text-lg font-normal mb-6 uppercase tracking-caption-mono-sm border-l-2 border-hostile pl-4">Disruption Narrative</h2>
           <p className="text-body text-sm leading-7 font-mono">
              [SYSTEM INTEL] Geopolitical tensions in the {flows[1].source} have significantly impacted the flow of {flows[1].item} to {flows[1].destination}. 
              Current disruption levels in the {flows[2].item} sector ({flows[2].disruption}%) exceed historical peaks. 
              Strategic reserves for {flows[3].item} are currently at 45% capacity across NATO member states.
           </p>
        </div>
      </div>
    </PageWrapper>
  );
}
