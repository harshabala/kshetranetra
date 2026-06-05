'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Chokepoint {
  id: string;
  name: string;
  location: string;
  type: string;
  strategic_value: string;
  threat_level: 'High' | 'Moderate' | 'Low';
  daily_transit_volume: string;
}

export default function ChokepointsPage() {
  const { data: chokepoints, loading, error, apiError, isDemoData } = useApiData<Chokepoint[]>('/api/chokepoints', []);

  return (
    <PageWrapper title="MARITIME CHOKEPOINTS" subtitle="STRATEGIC WATERWAYS // TRANSIT BLOCKADE MONITORING // ENERGY FLOW VULNERABILITIES" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-blue-400 animate-pulse font-mono py-2 uppercase text-[10px]">VERIFYING_WATERWAY_STATUS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">CHOKEPOINT_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(chokepoints || []).map((cp) => (
            <div key={cp.id} className="hud-panel p-6 space-y-4 border border-blue-500/20 hover:border-blue-500/50 transition-all group bg-[#080a0d]">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="text-[8px] text-white/30 uppercase font-black">{cp.type}</div>
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-blue-400 transition-colors leading-none">
                      {cp.name}
                    </h3>
                    <div className="text-[10px] text-blue-500/60 font-mono uppercase tracking-[0.2em]">{cp.location}</div>
                  </div>
                  <div className={`px-2 py-0.5 text-[8px] font-black uppercase border ${
                    cp.threat_level === 'High' ? 'border-red-500/30 text-red-500' : 'border-blue-500/30 text-blue-400'
                  }`}>
                    {cp.threat_level}
                  </div>
               </div>

               <div className="space-y-1 py-4 border-y border-white/5">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-1">Daily Transit Volume</div>
                  <div className="text-xs font-mono text-white/80">{cp.daily_transit_volume}</div>
               </div>

               <div className="space-y-2">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-1">Strategic Significance</div>
                  <p className="text-[10px] text-white/50 font-mono italic leading-relaxed">
                    {cp.strategic_value}
                  </p>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-blue-500/5 border border-blue-500/20 p-6 rounded flex gap-6 items-center">
            <div className="text-4xl font-black text-blue-500/20 italic font-mono tracking-tighter">NAV_CON_1</div>
            <p className="text-[10px] text-white/40 leading-relaxed italic">
              Maritime chokepoints are the most vulnerable nodes in the global supply chain. A single blockage or localized conflict in the Strait of Hormuz or Malacca can trigger immediate global energy and economic shocks. Operational focus remains on mine counter-measures (MCM), anti-submarine warfare (ASW), and protecting seabed infrastructure in these high-traffic corridors.
            </p>
        </div>
      </div>
    </PageWrapper>
  );
}
