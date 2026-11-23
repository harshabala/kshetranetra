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
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">PINGING_POLAR_SENSORS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">INFRA_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {(assets || []).map((asset) => (
            <div key={asset.id} className="hud-panel p-8 border border-hairline hover:border-white/40 transition-all bg-canvas/80 group relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 -mr-16 -mt-16 rotate-45 pointer-events-none" />
               
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="text-[11px] text-body-mid uppercase font-normal">{asset.type}</div>
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-blue-200 transition-colors">
                      {asset.name}
                    </h3>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{asset.region}</div>
                  </div>
                  <div className={`px-2 py-1 text-[11px] font-normal uppercase border ${ asset.criticality === 'Extreme' ? 'border-accent-sunset/30 text-accent-sunset' : 'border-hairline text-accent-breeze' }`}>
                    {asset.criticality} CRITICALITY
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 border-y border-hairline">
                    <div className="space-y-3">
                       <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Core Capabilities</h4>
                       <div className="space-y-2">
                          {asset.features.map((feat, fi) => (
                            <div key={fi} className="flex items-center gap-2 text-[11px] text-ink/60 font-mono">
                              <span className="w-1 h-1 bg-white/30"></span>
                              {feat}
                            </div>
                          ))}
                       </div>
                    </div>
                    <div className="space-y-3">
                       <h4 className="text-[11px] font-normal text-ink/20 uppercase tracking-caption-mono-sm">Current Status</h4>
                       <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${asset.status === 'Operational' ? 'bg-accent-breeze' : 'bg-accent-sunset'} animate-pulse`}></span>
                          <span className="text-xs font-normal text-ink italic uppercase tracking-caption-mono-sm">{asset.status}</span>
                       </div>
                    </div>
                  </div>

                  <div className="bg-white/5 p-4 rounded border border-hairline">
                     <p className="text-[11px] text-body-mid font-mono italic leading-relaxed">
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
