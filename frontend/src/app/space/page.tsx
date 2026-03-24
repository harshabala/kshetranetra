'use client'

import React from 'react';
import { SatelliteTracker } from '@/components/SatelliteTracker';

import satellitesData from '../../../../backend/app/seed/military_satellites.json';

export default function SpacePage() {
  const operational = satellitesData.filter((s: any) => s.status === 'operational').length;
  const partial = satellitesData.filter((s: any) => s.status === 'partially_operational').length;
  const defunct = satellitesData.filter((s: any) => s.status === 'defunct').length;

  const byCountry: Record<string, number> = {};
  satellitesData.forEach((s: any) => { byCountry[s.country] = (byCountry[s.country] || 0) + 1; });

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-6 font-mono">
      <div className="border-b border-slate-800 pb-6">
        <div className="text-indigo-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Orbital Intelligence</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Space Domain Awareness</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Military satellite constellation tracking, orbital analysis, and space-based ISR monitoring.</p>
      </div>

      {/* Stats Bar */}
      <div className="flex gap-4 flex-wrap">
        <div className="px-4 py-2 bg-[#0A0A0F] border border-slate-800 rounded-lg text-center">
          <span className="text-xl font-black text-white">{satellitesData.length}</span>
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

      <SatelliteTracker satellites={satellitesData as any} />

      {/* Space Warfare Brief */}
      <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg p-6 space-y-4">
        <h3 className="text-sm font-black text-white uppercase tracking-widest flex items-center gap-2">
          <span className="w-1 h-4 bg-indigo-500" /> Space as a Warfighting Domain
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase">Anti-Satellite Weapons (ASAT)</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Multiple nations have demonstrated kinetic and non-kinetic ASAT capabilities. The US (SM-3 Block IIA), Russia (Nudol A-235), China (SC-19/DN-3), and India (Mission Shakti) have all conducted successful kinetic kill vehicle tests against satellites. Co-orbital inspection and proximity operations by Russian Cosmos 2558 and Chinese Shijian-17 demonstrate soft-kill potential. Directed energy weapons and cyber attacks on ground stations represent emerging non-kinetic threats to space assets.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase">Space Debris & Kessler Syndrome</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Russia's 2021 Cosmos 1408 ASAT test generated 1,500+ trackable debris fragments in heavily-used LEO orbits (460-530km). China's 2007 FY-1C test produced 3,500+ fragments, many still in orbit. Combined with mega-constellation proliferation (Starlink 5,500+, OneWeb 600+), orbital congestion creates cascading collision risk. Military satellites in prime reconnaissance orbits face increasing debris encounter rates. Kessler Syndrome — self-sustaining collision cascade — threatens long-term orbital usability for all nations.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-[10px] font-black text-indigo-400 uppercase">Satellite Kill Chains</h4>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Modern military operations depend critically on space-based assets for ISR, communications, navigation, and early warning. Adversary kill chains target each dependency: GPS jamming/spoofing degrades precision munitions, SATCOM interference disrupts C2 networks, and ASAT strikes eliminate reconnaissance. Counter-space operations include electronic attack (uplink/downlink jamming), cyber infiltration of ground control stations, laser dazzling of optical sensors, and kinetic destruction as last resort. Space resilience through disaggregation, proliferation, and maneuverability is the primary defensive strategy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
