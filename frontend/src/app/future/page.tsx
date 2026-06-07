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
    <div className="min-h-screen bg-canvas p-8 font-mono">
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 text-ink">
        <header className="border-b border-white/20 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-normal tracking-tighter uppercase italic">
              Offset <span className="text-accent-sunset">III</span>
            </h1>
            <p className="text-body-mid text-sm mt-2 font-normal uppercase tracking-caption-mono-sm">
              NEXT-GEN ASSET MONITORING // HYPERSONIC & DIRECTED ENERGY DOMAINS
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-body-mid uppercase">Strategic Window</div>
            <div className="text-hostile text-xl font-normal font-mono">00:00:45 TO IMPACT</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-accent-twilight/5 border border-accent-twilight/20 text-[10px] uppercase text-accent-twilight leading-relaxed italic">
            <span className="font-normal block mb-1">HGV Persistence Notice</span>
            Hypersonic Glide Vehicles (HGV) maintain Mach 5+ through the atmosphere, following non-ballistic trajectories. Conventional radar systems may only provide terminal-phase detection (LT 2 minutes).
          </div>
          <div className="p-4 bg-canvas-soft border border-accent-sunset/20 text-[10px] uppercase text-accent-sunset leading-relaxed italic">
            <span className="font-normal block mb-1">DEW Cost Matrix</span>
            High Energy Lasers (HEL) provide a near-zero cost-per-intercept ($2.00 vs $2.1M for Tamir missiles). Active cooling cycles limit sustained firing rates in high-density drone environments.
          </div>
        </div>

        <FutureWarfareBrief hypersonics={hypersonics as any} directedEnergy={directedEnergy as any} />

        <div className="pt-8 border-t border-hairline grid grid-cols-1 md:grid-cols-3 gap-8 text-[10px] text-ink/20 uppercase tracking-caption-mono-sm font-normal leading-none">
          <div>// QUANTUM_RESISTANCE: ACTIVE</div>
          <div className="text-center">// NEURAL_SYNC: STANDBY</div>
          <div className="text-right">// ORBITAL_DAZZLE: NOMINAL</div>
        </div>
      </div>
    </div>
  );
}
