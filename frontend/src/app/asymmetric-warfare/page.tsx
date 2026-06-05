'use client';

import React, { useState, useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import AsymmetricWarfare from '@/components/AsymmetricWarfare';

import { useApiData } from '@/hooks/useApiData';

const FALLBACK_SCENARIOS = [
  {
    name: "Israel vs Hezbollah — Lebanon",
    conventional_force: { country: "Israel (IDF)", personnel: 170000, equipment: ["Merkava Mk4", "F-35I Adir", "Iron Dome"] },
    asymmetric_force: { name: "Hezbollah", personnel: 50000, tactics: ["Tunnel networks", "Rocket saturation"], weapons: ["Kornet ATGM", "Fateh-110"] },
    terrain: "Urban/tunnel/mountainous",
    conflict_type: "Hybrid warfare",
    historical_example: "2006 Lebanon War",
    asymmetric_advantages: ["Tunnel networks", "Civilian embedding"],
    conventional_vulnerabilities: ["Casualty risk", "Political timeline"],
    likely_outcome: "Military stalemate"
  },
  {
    name: "China vs Taiwan Guerrilla Resistance",
    conventional_force: { country: "China (PLA)", personnel: 400000, equipment: ["Type 99A MBT", "Type 055"] },
    asymmetric_force: { name: "Taiwan Territorial Defense", personnel: 2500000, tactics: ["Urban guerrilla", "Beach denial"], weapons: ["Javelin ATGM", "Hsiung Feng AShM"] },
    terrain: "Urban/coastal/mountainous",
    conflict_type: "Guerrilla",
    historical_example: "Concept: ODC (Overall Defense Concept)",
    asymmetric_advantages: ["Strait crossing difficulty", "Urban density"],
    conventional_vulnerabilities: ["Amphibious logistics", "Urban attrition"],
    likely_outcome: "Prohibitive costs for occupier"
  }
];

const CONFLICT_TYPES = ['All', 'Insurgency', 'Hybrid warfare', 'Proxy war', 'Guerrilla'];

export default function AsymmetricWarfarePage() {
  const { data: rawScenarios, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/asymmetric', FALLBACK_SCENARIOS);
  const scenarios = rawScenarios || FALLBACK_SCENARIOS;
  const [filterType, setFilterType] = useState('All');

  const filtered = useMemo(() => {
    if (filterType === 'All') return scenarios;
    return scenarios.filter((s) => s.conflict_type.toLowerCase() === filterType.toLowerCase());
  }, [filterType, scenarios]);

  return (
    <PageWrapper title="ASYMMETRIC WARFARE" subtitle="UNCONVENTIONAL TACTICS & HYBRID THREAT ANALYSIS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-2 uppercase text-[10px]">ANALYZING_UNCONVENTIONAL_THREATS...</div>}
        {error && <div className="text-[#ff0040] font-mono py-2 uppercase text-[10px]">THREAT_INTEL_FAILURE: {error}</div>}

        <div className="flex justify-center gap-4 mb-8">
           {CONFLICT_TYPES.map(t => (
             <button 
               key={t} 
               onClick={() => setFilterType(t)}
               className={`px-4 py-2 font-mono text-[10px] tracking-widest uppercase border ${
                 filterType === t ? 'border-kn-friendly bg-kn-friendly/10 text-kn-friendly' : 'border-white/10 text-gray-500'
               } transition`}
             >
               {t}
             </button>
           ))}
        </div>
        <AsymmetricWarfare scenarios={filtered as any} />
      </div>
    </PageWrapper>
  );
}
