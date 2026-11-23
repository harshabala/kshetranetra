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
        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs px-1">CALCULATING_LOGISTICS_TOPOLOGY...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">NETWORK_ACCESS_DENIED: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-hairline text-[11px] uppercase text-ink/60 leading-relaxed italic">
            <span className="text-accent-twilight font-normal block mb-1 font-mono">Intelligence Advisory</span>
            Supply chain nodes are currently vulnerable to regional choke point blockades. "Latency Days" are projected based on current maritime density and avoid-zones.
          </div>
          <div className="p-4 bg-canvas-soft border border-accent-sunset/20 text-[11px] uppercase text-accent-sunset leading-relaxed italic">
            <span className="font-normal block mb-1 font-mono">Resupply Bottleneck</span>
            Extended transit times (GT 12 Days) detected in 40% of trans-pacific routes. Alternate air-bridge protocols suggested for high-priority munitions.
          </div>
        </div>

        <div className="bg-canvas border border-hairline rounded-sm overflow-hidden p-4">
          <SupplyChainGraph hubs={hubsData || []} />
        </div>

        <div className="pt-8 border-t border-hairline grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-3">
            <h4 className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm leading-none font-mono">Throughput Definitions</h4>
            <div className="space-y-1 text-[11px] text-body-mid uppercase font-mono">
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
