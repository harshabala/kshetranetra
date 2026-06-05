'use client'

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { SatelliteTracker } from '@/components/SatelliteTracker';
import { useApiData } from '@/hooks/useApiData';

export default function SpacePage() {
  const { data: satellitesData, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/satellites', []);

  const data = satellitesData || [];
  const operational = data.filter((s: any) => s.status === 'operational').length;
  const partial = data.filter((s: any) => s.status === 'partially_operational').length;
  const defunct = data.filter((s: any) => s.status === 'defunct').length;

  const byCountry: Record<string, number> = {};
  data.forEach((s: any) => { byCountry[s.country] = (byCountry[s.country] || 0) + 1; });

  return (
    <PageWrapper title="SPACE DOMAIN AWARENESS" subtitle="ORBITAL INTELLIGENCE // CONSTELLATION TRACKING // SPACE-BASED ISR" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-6 pb-20">
        {loading && <div className="text-indigo-500 animate-pulse font-mono py-2 uppercase text-[10px]">SYNCING_ORBITAL_PHASING...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">SATCOM_UPLINK_ERROR: {error}</div>}

        {/* Stats Bar */}
        <div className="flex gap-4 flex-wrap">
          <div className="px-4 py-2 bg-[#0A0A0F] border border-slate-800 rounded-lg text-center">
            <span className="text-xl font-black text-white">{data.length}</span>
            <span className="text-[8px] text-slate-500 font-bold uppercase block">Total Tracked</span>
          </div>
          <div className="px-4 py-2 bg-[#0A0A0F] border border-slate-800 rounded-lg text-center">
            <span className="text-xl font-black text-green-400">{operational}</span>
            <span className="text-[8px] text-slate-500 font-bold uppercase block">Operational</span>
          </div>
          <div className="px-4 py-2 bg-[#0A0A0F] border border-slate-800 rounded-lg text-center">
            <span className="text-xl font-black text-amber-400">{partial}</span>
            <span className="text-[8px] text-slate-500 font-bold uppercase block">Partial</span>
          </div>
          <div className="px-4 py-2 bg-[#0A0A0F] border border-slate-800 rounded-lg text-center">
            <span className="text-xl font-black text-red-400">{defunct}</span>
            <span className="text-[8px] text-slate-500 font-bold uppercase block">Defunct</span>
          </div>
          <div className="flex-1" />
          {Object.entries(byCountry).sort((a, b) => b[1] - a[1]).map(([country, count]) => (
            <div key={country} className="px-3 py-2 bg-slate-900/30 border border-slate-800 rounded text-center">
              <span className="text-sm font-black text-white">{count}</span>
              <span className="text-[7px] text-slate-600 font-bold uppercase block">{country}</span>
            </div>
          ))}
        </div>

        <div className="hud-panel p-4">
          <SatelliteTracker satellites={data as any} />
        </div>

        {/* Space Warfare Brief */}
        <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg p-6 space-y-4">
          <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
            <span className="w-1 h-4 bg-indigo-500" /> Space as a Warfighting Domain
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-indigo-400 uppercase">Anti-Satellite Weapons (ASAT)</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed italic">
                Multiple nations have demonstrated kinetic and non-kinetic ASAT capabilities. The US (SM-3 Block IIA), Russia (Nudol A-235), China (SC-19/DN-3), and India (Mission Shakti) have all conducted successful kinetic kill vehicle tests against satellites.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-indigo-400 uppercase">Space Debris & Kessler Syndrome</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed italic">
                Debris fragmentation from ASAT tests create cascading collision risks. Military satellites in prime reconnaissance orbits face increasing encounter rates. Kessler Syndrome threatens long-term orbital usability.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-indigo-400 uppercase">Satellite Kill Chains</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed italic">
                Adversary kill chains target space dependencies: GPS jamming degrades precision munitions, SATCOM interference disrupts C2. Resilience through disaggregation and maneuverability is the primary defensive strategy.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
