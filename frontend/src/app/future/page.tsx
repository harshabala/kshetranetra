'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import FutureWarfareBrief from '@/components/FutureWarfareBrief';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_HYPERSONICS = [
  {
    "name": "DF-ZF (WU-14)",
    "country": "CHN",
    "type": "HGV",
    "status": "Operational",
    "key_capabilities": ["High maneuverability", "Evasion of THAAD/Aegis"]
  },
  {
    "name": "Avangard",
    "country": "RUS",
    "type": "HGV",
    "status": "Operational",
    "key_capabilities": ["Intercontinental reach", "Plasma-layer stealth"]
  },
  {
    "name": "Dark Eagle (LRHW)",
    "country": "USA",
    "type": "Boost-Glide",
    "status": "Testing",
    "key_capabilities": ["Precision strike", "Rapid response"]
  }
];

const FALLBACK_DIRECTED_ENERGY = [
  {
    "name": "Iron Beam",
    "country": "ISR",
    "type": "HEL",
    "status": "Operational Deployment",
    "key_capabilities": ["Infinite magazine", "Zero travel time"]
  },
  {
    "name": "LWSD",
    "country": "USA",
    "type": "HEL",
    "status": "Advanced Testing",
    "key_capabilities": ["Solid-state glass laser", "Scalable effects"]
  },
  {
    "name": "Peresvet",
    "country": "RUS",
    "type": "HEL",
    "status": "Operational",
    "key_capabilities": ["Satellite blinding", "Mobile escort"]
  }
];

export default function FuturePage() {
  const { data: hypersonics, loading: loadingH, error: errorH } = useApiData('/api/doctrines', FALLBACK_HYPERSONICS);
  const { data: directedEnergy, loading: loadingD, error: errorD } = useApiData('/api/doctrines', FALLBACK_DIRECTED_ENERGY);
  const loading = loadingH || loadingD;
  const error = errorH || errorD;

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 text-white">
        <header className="border-b border-white/20 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">
              Offset <span className="text-[#ffbf00]">III</span>
            </h1>
            <p className="text-white/40 text-sm mt-2 font-bold uppercase tracking-widest">
              NEXT-GEN ASSET MONITORING // HYPERSONIC & DIRECTED ENERGY DOMAINS
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Strategic Window</div>
            <div className="text-[#ff0040] text-xl font-bold font-mono">00:00:45 TO IMPACT</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-[#00e5ff]/5 border border-[#00e5ff]/20 text-[10px] uppercase text-[#00e5ff] leading-relaxed italic">
            <span className="font-black block mb-1">HGV Persistence Notice</span>
            Hypersonic Glide Vehicles (HGV) maintain Mach 5+ through the atmosphere, following non-ballistic trajectories. Conventional radar systems may only provide terminal-phase detection (LT 2 minutes).
          </div>
          <div className="p-4 bg-[#ffbf00]/5 border border-[#ffbf00]/20 text-[10px] uppercase text-[#ffbf00] leading-relaxed italic">
            <span className="font-black block mb-1">DEW Cost Matrix</span>
            High Energy Lasers (HEL) provide a near-zero cost-per-intercept ($2.00 vs $2.1M for Tamir missiles). Active cooling cycles limit sustained firing rates in high-density drone environments.
          </div>
        </div>

        <FutureWarfareBrief hypersonics={hypersonics as any} directedEnergy={directedEnergy as any} />

        <div className="pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-3 gap-8 text-[10px] text-white/20 uppercase tracking-widest font-black leading-none">
          <div>// QUANTUM_RESISTANCE: ACTIVE</div>
          <div className="text-center">// NEURAL_SYNC: STANDBY</div>
          <div className="text-right">// ORBITAL_DAZZLE: NOMINAL</div>
        </div>
      </div>
    </div>
  );
}
