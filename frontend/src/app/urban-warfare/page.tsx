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

export default function UrbanWarfarePage() {
  const { data: profiles, loading, error, apiError, isDemoData } = useApiData<TerrainProfile[]>('/api/terrain/by-type/urban', []);

  return (
    <PageWrapper title="URBAN WARFARE OPERATIONS" subtitle="MEGACITY SIEGE // VERTICAL MANEUVER // COLLATERAL MINIMIZATION" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-body animate-pulse font-mono py-2 uppercase text-[11px]">MAPPING_DENSE_STRUCTURAL_GRIDS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">ENVIRONMENT_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {(profiles || []).map((profile) => (
            <div key={profile.id} className="hud-panel p-8 border border-hairline hover:border-white/30 transition-all bg-canvas/80 group">
               <div className="flex justify-between items-start mb-6">
                  <div>
                    <h3 className="text-2xl font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                      {profile.name}
                    </h3>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{profile.region}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-body-mid uppercase font-normal">Climate Profile</div>
                    <div className="text-[11px] font-mono text-ink/60">{profile.climate}</div>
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
        
        <div className="bg-white/5 border border-hairline p-6 rounded flex gap-6 items-center">
            <div className="text-2xl text-ink/20 font-normal italic">ENV-IND-U</div>
            <p className="text-[11px] text-body-mid leading-relaxed italic">
              Urban environments negate traditional stand-off range advantages. The 'three-block war' paradigm involves vertical maneuver (subterranean to rooftop), extremely high ammunition consumption, and complex casualty evacuation protocols. Integrated sensor fusion is required to differentiate between combatants and non-combatants in high-density megacities.
            </p>
        </div>
      </div>
    </PageWrapper>
  );
}
