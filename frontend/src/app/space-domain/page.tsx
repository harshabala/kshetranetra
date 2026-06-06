'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Satellite {
  name: string;
  norad_id: string;
  country: string;
  type: string;
  orbit: 'LEO' | 'MEO' | 'GEO' | 'HEO' | 'SSO';
  altitude_km: number;
  period_minutes: number;
  inclination_deg: number;
  launch_year: number;
  status: string;
  description: string;
}

export default function SpaceDomainPage() {
  const { data: satellites, loading, error, apiError, isDemoData } = useApiData<Satellite[]>('/api/satellites', []);

  const orbitStats = (satellites || []).reduce((acc: any, s) => {
    acc[s.orbit] = (acc[s.orbit] || 0) + 1;
    return acc;
  }, {});

  return (
    <PageWrapper title="SPACE DOMAIN AWARENESS" subtitle="ORBITAL ORDER OF BATTLE // SIGINT & IMINT CONSTELLATION TRACKING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-cyan-400 animate-pulse font-mono py-2 uppercase text-[10px]">REFINING_EPHEMERIS_DATA...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">SPACE_UPLINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(orbitStats).map(([orbit, count]) => (
            <div key={orbit} className="bg-white/5 border border-white/10 p-4 rounded-lg text-center">
              <div className="text-[8px] text-white/30 uppercase font-black mb-1">{orbit} Constellation</div>
              <div className="text-xl font-black text-cyan-400 font-mono">{count as number}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4">
          {(satellites || []).map((s, i) => (
            <div key={i} className="hud-panel p-6 border-l-4 border-l-cyan-500/50 flex flex-col md:flex-row justify-between gap-8 hover:bg-white/5 transition-all group">
              <div className="flex-1 space-y-3">
                 <div className="flex items-center gap-3">
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-cyan-400 transition-colors">
                      {s.name}
                    </h3>
                    <span className="px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/30 text-[9px] text-cyan-400 font-black uppercase tracking-widest">
                       NORAD {s.norad_id}
                    </span>
                 </div>
                 <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest border-b border-white/5 pb-2">
                    {s.country} // {s.type} // {s.orbit} ORBIT // EST. {s.launch_year}
                 </div>
                 <p className="text-[10px] text-white/60 leading-relaxed italic max-w-2xl">
                    {s.description}
                 </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-8 md:w-96 shrink-0 border-l border-white/5 pl-8">
                 <div>
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Altitude</div>
                    <div className="text-sm font-black text-white font-mono">{s.altitude_km} KM</div>
                 </div>
                 <div>
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Inclination</div>
                    <div className="text-sm font-black text-white font-mono">{s.inclination_deg}°</div>
                 </div>
                 <div className="hidden md:block">
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Status</div>
                    <div className={`text-[10px] font-black uppercase ${s.status === 'operational' ? 'text-hud-green' : 'text-hud-amber'}`}>
                       {s.status}
                    </div>
                 </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-cyan-500/5 border border-cyan-500/20 p-6 rounded-lg">
          <h4 className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.2em] mb-2">Space-Based Force Multipliers</h4>
          <p className="text-[10px] text-cyan-400/70 leading-relaxed italic">
            Military space assets provide the foundation for modern network-centric warfare. Secure communications, precision PNT (Positioning, Navigation, and Timing), and persistent global ISR (Intelligence, Surveillance, and Reconnaissance) are critical dependencies for all kinetic operations. Denial of service in the space domain remains the primary objective for near-peer adversaries in the initial phase of conflict.
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
