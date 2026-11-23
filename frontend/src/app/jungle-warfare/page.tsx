'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface TerrainProfile {
  id: string;
  name: string;
  region: string;
  terrain_type: string;
  climate: string;
  military_implications: {
    mobility: string;
    concealment: string;
    logistics: string;
    air_operations: string;
    special_considerations: string[];
  };
}

export default function JungleWarfarePage() {
  const { data: profiles, loading, error, apiError, isDemoData } = useApiData<TerrainProfile[]>('/api/terrain/by-type/jungle', []);

  return (
    <PageWrapper title="JUNGLE WARFARE OPERATIONS" subtitle="TRIPLE-CANOPY ENVIRONMENTS // FLUVIAL MANEUVER // HUMIDITY SURVIVAL" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">PENETRATING_DENSE_FOLIAGE...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">ENVIRONMENT_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {(profiles || []).map((profile) => (
            <div key={profile.id} className="hud-panel p-8 border border-accent-breeze/10 hover:border-accent-breeze/40 transition-all bg-canvas/80 group">
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                      {profile.name}
                    </h3>
                    <div className="text-[11px] text-accent-breeze/60 font-mono uppercase tracking-caption-mono-sm">{profile.region}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-body-mid uppercase font-normal">Climate Profile</div>
                    <div className="text-[11px] font-mono text-accent-breeze/80">{profile.climate}</div>
                  </div>
               </div>

               <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-4">
                        <div className="space-y-1">
                           <div className="text-[11px] text-ink/20 uppercase font-normal">Mobility Constraint</div>
                           <div className="text-[11px] text-ink/60 font-mono italic leading-relaxed">{profile.military_implications.mobility}</div>
                        </div>
                        <div className="space-y-1">
                           <div className="text-[11px] text-ink/20 uppercase font-normal">Concealment Rating</div>
                           <div className="text-[11px] text-ink/60 font-mono italic leading-relaxed">{profile.military_implications.concealment}</div>
                        </div>
                     </div>
                     <div className="space-y-4">
                        <div className="space-y-1">
                           <div className="text-[11px] text-ink/20 uppercase font-normal">Logistics Signature</div>
                           <div className="text-[11px] text-ink/60 font-mono italic leading-relaxed">{profile.military_implications.logistics}</div>
                        </div>
                        <div className="space-y-1">
                           <div className="text-[11px] text-ink/20 uppercase font-normal">Air Support Opacity</div>
                           <div className="text-[11px] text-ink/60 font-mono italic leading-relaxed">{profile.military_implications.air_operations}</div>
                        </div>
                     </div>
                  </div>

                  <div className="pt-6 border-t border-hairline">
                     <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-3">Tactical Complications</h4>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {profile.military_implications.special_considerations.map((spec, si) => (
                           <div key={si} className="flex items-center gap-2 text-[11px] text-body-mid font-mono">
                             <span className="w-1 h-1 bg-accent-breeze"></span>
                             {spec}
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
            </div>
          ))}
        </div>
        
        <div className="bg-accent-breeze/5 border border-accent-breeze/20 p-6 rounded flex gap-6 items-center">
            <div className="text-2xl text-accent-breeze/60 font-normal">ENV-IND-J</div>
            <p className="text-[11px] text-body-mid leading-relaxed italic">
              Specialized jungle warfare training remains a critical gap for conventional armor-centric forces. The prevalence of triple-canopy forest in contested Indo-Pacific theaters necessitates a shift towards riverine maneuver, light infantry infiltration, and low-observable logistics. Equipment must be treated for sustained 100% humidity environments to prevent rapid degradation.
            </p>
        </div>
      </div>
    </PageWrapper>
  );
}
