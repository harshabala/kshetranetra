'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Satellite {
  id: string;
  name: string;
  country: string;
  type: string;
  orbit: string;
  launch_date: string;
  status: string;
  capabilities: string[];
}

export default function SpaceAssetsPage() {
  const { data: satellites, loading, error, apiError, isDemoData } = useApiData<Satellite[]>('/api/satellites', []);

  return (
    <PageWrapper title="SPACE DOMAIN AWARENESS" subtitle="ORBITAL ASSETS // SIGINT CONSTELLATIONS // KINETIC KILL VEHICLES" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-purple-400 animate-pulse font-mono py-2 uppercase text-[10px]">REESTABLISHING_UPLINK_COMMUNICATIONS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">ORBITAL_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(satellites || []).map((s) => (
            <div key={s.id} className="hud-panel p-6 space-y-4 border border-purple-500/10 hover:border-purple-500/40 transition-all group bg-[#0a080d]">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-purple-400 transition-colors">
                      {s.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest">{s.country} // {s.type}</div>
                  </div>
                  <div className={`px-2 py-0.5 text-[8px] font-black uppercase border ${
                    s.status === 'Active' ? 'border-hud-green/30 text-hud-green' : 'border-purple-500/30 text-purple-400'
                  }`}>
                    {s.status}
                  </div>
               </div>

               <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/5">
                  <div className="space-y-1">
                    <div className="text-[8px] text-white/20 uppercase font-black">Orbit Type</div>
                    <div className="text-[10px] text-white/70 font-mono italic">{s.orbit}</div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="text-[8px] text-white/20 uppercase font-black">Launch Ref</div>
                    <div className="text-[10px] text-white/70 font-mono italic">{s.launch_date}</div>
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-1">Mission Payload</div>
                  <div className="flex flex-wrap gap-2">
                     {s.capabilities.map((cap, ci) => (
                       <span key={ci} className="px-1.5 py-0.5 bg-purple-500/5 border border-purple-500/10 text-[8px] text-purple-400/60 uppercase font-mono">
                         {cap}
                       </span>
                     ))}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-purple-500/5 border border-purple-500/20 p-6 rounded flex gap-6 items-center">
            <div className="w-12 h-12 border border-purple-500/20 flex items-center justify-center shrink-0">
               <div className="w-8 h-8 rounded-full border-2 border-purple-500/40 border-t-purple-500 animate-spin" />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-purple-400 uppercase tracking-[0.2em] mb-1">Orbital Contestation</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Space is no longer a sanctuary. Multi-domain operations now depend entirely on space-based PNT (Position, Navigation, and Timing), ISR (Intelligence, Surveillance, Reconnaissance), and tactical SATCOM. The proliferation of co-orbital antisatellite (ASAT) capabilities and directed energy dazzling forces a shift toward resilient, disaggregated constellations (e.g., Starshield) and rapid launch-on-demand architectures.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
