'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Constellation {
  name: string;
  country: string;
  constellation_size: number;
  orbit: string;
  primary_role: string;
  status: string;
  jamming_resistance: string;
  key_features: string[];
}

export default function SatCommsPage() {
  const { data: constellations, loading, error, apiError, isDemoData } = useApiData<Constellation[]>('/api/sat-comms', []);

  return (
    <PageWrapper title="SATELLITE COMMUNICATIONS" subtitle="ORBITAL BACKHAUL // SECURE DATA RELAY // SPECTRUM PERSISTENCE" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-purple-400 animate-pulse font-mono py-2 uppercase text-[10px]">VERIFYING_CONSTELLATION_UPLINKS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">SATCOM_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(constellations || []).map((c, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-purple-500/10 hover:border-purple-500/40 transition-all group bg-[#08080d]">
               <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-purple-400 transition-colors leading-none">
                      {c.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest leading-none">{c.country} // {c.orbit}</div>
                  </div>
                  <div className={`px-2 py-0.5 text-[8px] font-black uppercase border ${
                    c.status === 'Operational' ? 'border-hud-green/30 text-hud-green' : 'border-purple-500/30 text-purple-400'
                  }`}>
                    {c.status}
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/5">
                  <div className="space-y-1">
                    <div className="text-[8px] text-white/20 uppercase font-black">Capacity</div>
                    <div className="text-sm font-black text-white italic">{c.constellation_size.toLocaleString()} <span className="text-[10px] text-white/40 not-italic uppercase font-mono">Units</span></div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="text-[8px] text-white/20 uppercase font-black">Jamming Resistance</div>
                    <div className="text-[10px] font-black text-purple-400 uppercase italic">{c.jamming_resistance}</div>
                  </div>
               </div>

               <div className="space-y-1">
                  <div className="text-[8px] text-white/20 uppercase font-black">Primary Mission</div>
                  <div className="text-[10px] text-white/70 font-mono italic leading-relaxed">{c.primary_role}</div>
               </div>

               <div className="pt-2 border-t border-white/5">
                  <div className="flex flex-wrap gap-2">
                     {c.key_features.map((feat, fi) => (
                       <span key={fi} className="px-1.5 py-0.5 bg-purple-500/5 border border-purple-500/10 text-[8px] text-purple-400/60 uppercase font-mono">
                         {feat}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-purple-500/5 border border-purple-500/20 p-6 rounded flex gap-8 items-start relative overflow-hidden">
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-black text-purple-500/10 italic font-mono tracking-tighter uppercase">SAT_WAR</div>
               <div className="text-xs font-black text-purple-400/60 italic font-mono tracking-tighter uppercase">SPECTRUM_SUPERIORITY</div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em] mb-2">Tactical Mesh Resilience</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                The emergence of massive LEO constellations (e.g., Starshield) has fundamentally altered the vulnerability profile of military communications. By utilizing thousands of cross-linked nodes, these networks provide a self-healing 'tactical mesh' that is nearly impossible to decapitate via traditional kinetic ASAT strikes. Anti-jamming efforts now focus on ground-terminal interdiction and complex waveform interference.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
