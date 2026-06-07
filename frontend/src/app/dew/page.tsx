'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface DEWSystem {
  name: string;
  country: string;
  type: 'Laser' | 'HPM' | 'Particle Beam';
  power_output_kw: number;
  deployment_status: string;
  platform: string;
  key_targets: string[];
}

export default function DEWPage() {
  const { data: systems, loading, error, apiError, isDemoData } = useApiData<DEWSystem[]>('/api/dew', []);

  return (
    <PageWrapper title="DIRECTED ENERGY WEAPONS (DEW)" subtitle="HIGH-ENERGY LASERS // MICROWAVE INTERDICTION // SPEED-OF-LIGHT DEFENSE" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-sunset-soft animate-pulse font-mono py-2 uppercase text-[10px]">CALIBRATING_OPTICAL_ARRAYS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[10px]">DEW_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(systems || []).map((s, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-accent-sunset/20 hover:border-accent-sunset/50 transition-all group relative">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-sunset-soft transition-colors">
                      {s.name}
                    </h3>
                    <div className="text-[10px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{s.country} // {s.type}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[8px] text-body-mid uppercase font-normal mb-1">Power Output</div>
                    <div className="text-sm font-normal text-accent-sunset italic">{s.power_output_kw} KW</div>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline">
                  <div className="space-y-1">
                     <div className="text-[8px] text-body-mid uppercase font-normal">Platform</div>
                     <div className="text-[10px] text-ink/70 font-mono italic">{s.platform}</div>
                  </div>
                  <div className="space-y-1">
                     <div className="text-[8px] text-body-mid uppercase font-normal">Status</div>
                     <div className={`text-[10px] font-normal uppercase ${s.deployment_status === 'Operational' ? 'text-ink' : 'text-accent-sunset'}`}>
                        {s.deployment_status}
                     </div>
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="text-[8px] text-ink/20 uppercase font-normal mb-1">Neutralization Profile</div>
                  <div className="flex flex-wrap gap-2">
                     {s.key_targets.map((target, ti) => (
                       <span key={ti} className="px-1.5 py-0.5 bg-amber-500/5 border border-accent-sunset/10 text-[8px] text-accent-sunset-soft/60 uppercase font-mono">
                         {target}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-amber-500/5 border border-accent-sunset/20 p-6 rounded flex gap-6 items-center">
            <div className="w-12 h-12 border border-accent-sunset/20 flex items-center justify-center shrink-0">
               <div className="w-1 h-8 bg-amber-500 animate-pulse" />
            </div>
            <div>
              <h4 className="text-[10px] font-normal text-accent-sunset uppercase tracking-caption-mono-sm mb-1">Point Defense Evolution</h4>
              <p className="text-[10px] text-body-mid leading-relaxed italic">
                Directed energy represents the first viable countermeasure to the 'magazine depth' problem and hypersonic maneuvering. By engaging targets at the speed of light with a near-infinite magazine (dependent only on power supply), DEW systems are redefining point defense against drone swarms, ASCMs, and mortar rounds. Cooling and energy storage remain the primary engineering constraints for maritime and airborne platforms.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
