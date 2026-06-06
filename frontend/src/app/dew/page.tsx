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
        {loading && <div className="text-amber-400 animate-pulse font-mono py-2 uppercase text-[10px]">CALIBRATING_OPTICAL_ARRAYS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">DEW_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(systems || []).map((s, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-amber-500/20 hover:border-amber-500/50 transition-all group relative">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-amber-400 transition-colors">
                      {s.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest">{s.country} // {s.type}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Power Output</div>
                    <div className="text-sm font-black text-amber-500 italic">{s.power_output_kw} KW</div>
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/5">
                  <div className="space-y-1">
                     <div className="text-[8px] text-white/30 uppercase font-black">Platform</div>
                     <div className="text-[10px] text-white/70 font-mono italic">{s.platform}</div>
                  </div>
                  <div className="space-y-1">
                     <div className="text-[8px] text-white/30 uppercase font-black">Status</div>
                     <div className={`text-[10px] font-black uppercase ${s.deployment_status === 'Operational' ? 'text-hud-green' : 'text-amber-500'}`}>
                        {s.deployment_status}
                     </div>
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-1">Neutralization Profile</div>
                  <div className="flex flex-wrap gap-2">
                     {s.key_targets.map((target, ti) => (
                       <span key={ti} className="px-1.5 py-0.5 bg-amber-500/5 border border-amber-500/10 text-[8px] text-amber-400/60 uppercase font-mono">
                         {target}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-amber-500/5 border border-amber-500/20 p-6 rounded flex gap-6 items-center">
            <div className="w-12 h-12 border border-amber-500/20 flex items-center justify-center shrink-0">
               <div className="w-1 h-8 bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.6)] animate-pulse" />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em] mb-1">Point Defense Evolution</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Directed energy represents the first viable countermeasure to the 'magazine depth' problem and hypersonic maneuvering. By engaging targets at the speed of light with a near-infinite magazine (dependent only on power supply), DEW systems are redefining point defense against drone swarms, ASCMs, and mortar rounds. Cooling and energy storage remain the primary engineering constraints for maritime and airborne platforms.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
