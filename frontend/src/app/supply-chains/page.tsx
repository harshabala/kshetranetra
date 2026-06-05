'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import SupplyChainGraph from '@/components/SupplyChainGraph';
import { useApiData } from '@/hooks/useApiData';

interface Route {
  from: string;
  mode: string;
  latency_days: number;
}

interface Hub {
  region: string;
  primary_hub: string;
  throughput_index: number;
  routes: Route[];
}

export default function SupplyChainPage() {
  const { data: hubsData, loading, error, apiError, isDemoData } = useApiData<Hub[]>('/api/supply-chains', []);

  return (
    <PageWrapper title="GLOBAL LOGISTICS" subtitle="SUPPLY CHAIN TOPOLOGY // SUSTAINMENT & RESUPPLY NETWORKS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">
        {loading && <div className="text-[#00e5ff] animate-pulse font-mono py-2 uppercase text-xs px-1">CALCULATING_LOGISTICS_TOPOLOGY...</div>}
        {error && <div className="text-[#ff0040] font-mono py-2 uppercase text-xs px-1">NETWORK_ACCESS_DENIED: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-white/10 text-[10px] uppercase text-white/60 leading-relaxed italic">
            <span className="text-[#00e5ff] font-bold block mb-1 font-mono">Intelligence Advisory</span>
            Supply chain nodes are currently vulnerable to regional choke point blockades. "Latency Days" are projected based on current maritime density and avoid-zones.
          </div>
          <div className="p-4 bg-[#ffbf00]/5 border border-[#ffbf00]/20 text-[10px] uppercase text-[#ffbf00] leading-relaxed italic">
            <span className="font-bold block mb-1 font-mono">Resupply Bottleneck</span>
            Extended transit times (GT 12 Days) detected in 40% of trans-pacific routes. Alternate air-bridge protocols suggested for high-priority munitions.
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl overflow-hidden shadow-[0_0_50px_-12px_rgba(0,229,255,0.05)] p-4">
          <SupplyChainGraph hubs={hubsData || []} />
        </div>

        <div className="pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest leading-none font-mono">Throughput Definitions</h4>
            <div className="space-y-1 text-[9px] text-white/40 uppercase font-mono">
              <div>Optimal: GT 90% (Zero Hub Saturation)</div>
              <div>Constrained: 70-90% (Active Delay Buffering)</div>
              <div>Critical: LT 70% (Network Segmentation Imminent)</div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
