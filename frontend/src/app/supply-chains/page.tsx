'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import SupplyChainGraph from '@/components/SupplyChainGraph';

const hubsData = [
  {
    "region": "Indo-Pacific",
    "primary_hub": "SGP",
    "throughput_index": 0.92,
    "routes": [
      { "from": "West Coast USA", "mode": "Sea", "latency_days": 18 },
      { "from": "Australia", "mode": "Sea", "latency_days": 8 },
      { "from": "India", "mode": "Sea", "latency_days": 5 }
    ]
  },
  {
    "region": "Europe",
    "primary_hub": "NLD",
    "throughput_index": 0.88,
    "routes": [
      { "from": "East Coast USA", "mode": "Sea", "latency_days": 10 },
      { "from": "Middle East", "mode": "Pipe/Sea", "latency_days": 12 }
    ]
  },
  {
    "region": "Middle East",
    "primary_hub": "ARE",
    "throughput_index": 0.85,
    "routes": [
      { "from": "Europe", "mode": "Sea", "latency_days": 7 },
      { "from": "Asia", "mode": "Sea", "latency_days": 14 }
    ]
  }
];

export default function SupplyChainPage() {
  return (
    <PageWrapper title="GLOBAL LOGISTICS" subtitle="SUPPLY CHAIN TOPOLOGY // SUSTAINMENT & RESUPPLY NETWORKS">
      <div className="max-w-7xl mx-auto space-y-8">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-white/10 text-[10px] uppercase text-white/60 leading-relaxed italic">
            <span className="text-[#00e5ff] font-bold block mb-1">Intelligence Advisory</span>
            Supply chain nodes are currently vulnerable to regional choke point blockades. "Latency Days" are projected based on current maritime density and avoid-zones.
          </div>
          <div className="p-4 bg-[#ffbf00]/5 border border-[#ffbf00]/20 text-[10px] uppercase text-[#ffbf00] leading-relaxed italic">
            <span className="font-bold block mb-1">Resupply Bottleneck</span>
            Extended transit times (GT 12 Days) detected in 40% of trans-pacific routes. Alternate air-bridge protocols suggested for high-priority munitions.
          </div>
        </div>

        <SupplyChainGraph hubs={hubsData} />

        <div className="pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest leading-none">Throughput Definitions</h4>
            <div className="space-y-1 text-[9px] text-white/40 uppercase">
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
