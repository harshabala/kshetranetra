'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface ShippingLane {
  id: string;
  name: string;
  route: string;
  importance: string;
  vulnerability_index: number;
  security_level: string;
  choke_point: boolean;
}

export default function ShippingPage() {
  const { data: lanes, loading, error, apiError, isDemoData } = useApiData<ShippingLane[]>('/api/shipping', []);

  return (
    <PageWrapper title="GLOBAL SHIPPING LANES" subtitle="MARITIME COMMERCE // LOGISTICS FLOW // VULNERABILITY ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-teal-400 animate-pulse font-mono py-2 uppercase text-[10px]">MAPPING_MARITIME_LOGISTICS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">LOGISTICS_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(lanes || []).map((lane) => (
            <div key={lane.id} className="hud-panel p-6 space-y-4 border border-teal-500/10 hover:border-teal-500/40 transition-all group bg-[#080d0d]">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="text-xl font-black text-white italic tracking-tighter uppercase group-hover:text-teal-400 transition-colors leading-none">
                      {lane.name}
                    </h3>
                    <div className="text-[10px] text-teal-500/60 font-mono uppercase tracking-[0.2em]">{lane.route}</div>
                  </div>
                  <div className={`px-2 py-0.5 text-[8px] font-black uppercase border ${
                    lane.security_level === 'high' ? 'border-[#00ff41]/30 text-[#00ff41]' : 
                    lane.security_level === 'contested' ? 'border-red-500/30 text-red-500' : 'border-teal-500/30 text-teal-400'
                  }`}>
                    Security: {lane.security_level}
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-8 py-4 border-y border-white/5">
                  <div className="space-y-1">
                    <div className="text-[8px] text-white/20 uppercase font-black mb-1">Importance</div>
                    <div className="text-[11px] text-white/60 font-mono italic leading-relaxed">{lane.importance}</div>
                  </div>
                  <div className="text-right space-y-1">
                     <div className="text-[8px] text-white/20 uppercase font-black mb-1">Vulnerability Index</div>
                     <div className={`text-xl font-black italic ${
                       lane.vulnerability_index > 7 ? 'text-red-500' : 
                       lane.vulnerability_index > 4 ? 'text-orange-500' : 'text-[#00ff41]'
                     }`}>
                       {lane.vulnerability_index}/10
                     </div>
                  </div>
               </div>

               {lane.choke_point && (
                 <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 border border-red-500/20 text-[9px] text-red-500 font-black uppercase tracking-widest w-fit">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping"></span>
                    Strategic Chokepoint Detected
                 </div>
               )}
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
