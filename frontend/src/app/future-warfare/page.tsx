'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import FutureWarfareBrief from '@/components/FutureWarfareBrief';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_HYPERSONICS = [
  { name: "DF-ZF (WU-14)", country: "CHN", type: "HGV", status: "Operational", key_capabilities: ["High maneuverability"] },
  { name: "Avangard", country: "RUS", type: "HGV", status: "Operational", key_capabilities: ["Intercontinental reach"] },
  { name: "Dark Eagle", country: "USA", type: "Boost-Glide", status: "Testing", key_capabilities: ["Precision strike"] }
];

const FALLBACK_DIRECTED_ENERGY = [
  { name: "Iron Beam", country: "ISR", type: "HEL", status: "Deployed", key_capabilities: ["Infinite magazine"] },
  { name: "LWSD", country: "USA", type: "HEL", status: "Testing", key_capabilities: ["Solid-state laser"] }
];

export default function FutureWarfarePage() {
  const { data: hypersonics, loading: loadingH, error: errorH } = useApiData('/api/doctrines', FALLBACK_HYPERSONICS);
  const { data: directedEnergy, loading: loadingD, error: errorD } = useApiData('/api/doctrines', FALLBACK_DIRECTED_ENERGY);
  const loading = loadingH || loadingD;
  const error = errorH || errorD;

  return (
    <PageWrapper title="FUTURE WARFARE" subtitle="HYPERSONIC GLIDE VEHICLES & DIRECTED ENERGY SYSTEMS">
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-[#00e5ff]/5 border border-[#00e5ff]/20 text-[11px] uppercase text-[#00e5ff] leading-relaxed font-mono">
            <span className="font-black block mb-2 text-white">// HYPERSONIC PERSISTENCE</span>
            HGV systems maintain Mach 5+ through atmospheric flight, following non-ballistic trajectories to evade existing missile defense architectures.
          </div>
          <div className="p-6 bg-[#ffbf00]/5 border border-[#ffbf00]/20 text-[11px] uppercase text-[#ffbf00] leading-relaxed font-mono">
            <span className="font-black block mb-2 text-white">// ENERGY COST ASYMMETRY</span>
            Directed Energy Weapons (DEW) provide near-zero cost-per-intercept ($2.00 vs $2.1M for Tamir). Active cooling cycles remain the primary operational constraint.
          </div>
        </div>

        <FutureWarfareBrief hypersonics={hypersonics as any} directedEnergy={directedEnergy as any} />
      </div>
    </PageWrapper>
  );
}
