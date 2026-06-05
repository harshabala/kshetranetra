'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface InfraAsset {
  id: string;
  name: string;
  type: string;
  region: string;
  status: string;
  criticality: string;
  features: string[];
  notes: string;
}

export default function ArcticInfraPage() {
  const { data: assets, loading, error, apiError, isDemoData } = useApiData<InfraAsset[]>('/api/arctic-infra', []);

  return (
    <PageWrapper title="ARCTIC STRATEGIC INFRASTRUCTURE" subtitle="POLAR BASES // EARLY WARNING NODES // LOGISTICS TERMINALS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-white animate-pulse font-mono py-2 uppercase text-[10px]">PINGING_POLAR_SENSORS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">INFRA_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(assets || []).map((asset) => (
            <div key={asset.id} className="hud-panel p-8 border border-white/10 hover:border-white/40 transition-all bg-[#0d0d0f]/80 group relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 -mr-16 -mt-16 rotate-45 pointer-events-none" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="text-[8px] text-white/30 uppercase font-black">{asset.type}</div>
                    <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase group-hover:text-blue-200 transition-colors">
                      {asset.name}
                    </h3>
                    <div className="text-[10px] text-white/50 font-mono uppercase tracking-[0.2em]">{asset.region}</div>
                  </div>
                  <div className={`px-2 py-1 text-[9px] font-black uppercase border ${
                    asset.criticality === 'Extreme' ? 'border-orange-500/30 text-orange-500' : 'border-blue-500/30 text-blue-400'
                  }`}>
                    {asset.criticality} CRITICALITY
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 border-y border-white/5">
                    <div className="space-y-3">
                       <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest">Core Capabilities</h4>
                       <div className="space-y-2">
                          {asset.features.map((feat, fi) => (
                            <div key={fi} className="flex items-center gap-2 text-[10px] text-white/60 font-mono">
                              <span className="w-1 h-1 bg-white/30"></span>
                              {feat}
                            </div>
                          ))}
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[10px] font-black text-white/20 uppercase tracking-widest">Current Status</h4>
                       <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${asset.status === 'Operational' ? 'bg-[#00ff41] shadow-[0_0_8px_rgba(0,255,65,0.4)]' : 'bg-orange-500'} animate-pulse`}></span>
                          <span className="text-xs font-black text-white italic uppercase tracking-widest">{asset.status}</span>
                       </div>
                    </div>
                  </div>

                  <div className="bg-white/5 p-4 rounded border border-white/5">
                     <p className="text-[10px] text-white/40 font-mono italic leading-relaxed">
                       {asset.notes}
                     </p>
                  </div>
               </div>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
