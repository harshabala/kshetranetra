'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import CyberThreatFrontend from '@/components/CyberThreatFrontend';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  {
    "country": "USA",
    "cyber_command": "USCYBERCOM",
    "offensive_capability": 0.95,
    "defensive_capability": 0.90,
    "key_units": ["780th Military Intelligence Brigade", "Cyber National Mission Force"],
    "specializations": ["Cloud Warfare", "Critical Infrastructure Disruption", "AI-Driven CNE"],
    "budget_est_billion": 13.5
  },
  {
    "country": "RUS",
    "cyber_command": "GRU / FSB Unit 26165 & 74455",
    "offensive_capability": 0.92,
    "defensive_capability": 0.75,
    "key_units": ["Fancy Bear (APT28)", "Sandworm"],
    "specializations": ["Influence Operations", "Power Grid Disruption", "Zero-Day Exploitation"],
    "budget_est_billion": 4.0
  },
  {
    "country": "CHN",
    "cyber_command": "PLA Strategic Support Force",
    "offensive_capability": 0.90,
    "defensive_capability": 0.88,
    "key_units": ["SSB Unit 61398", "APT41"],
    "specializations": ["Industrial Espionage", "Satellite Interference", "Quantum Decryption Readiness"],
    "budget_est_billion": 9.0
  },
  {
    "country": "ISR",
    "cyber_command": "Unit 8200",
    "offensive_capability": 0.94,
    "defensive_capability": 0.92,
    "key_units": ["Cyber Directorate"],
    "specializations": ["Mobile Surveillance", "SCADA Vulnerability", "Signal Intelligence"],
    "budget_est_billion": 2.5
  },
  {
    "country": "PRK",
    "cyber_command": "Bureau 121",
    "offensive_capability": 0.82,
    "defensive_capability": 0.40,
    "key_units": ["Lazarus Group (APT38)"],
    "specializations": ["Financial Theft / Crypto", "Ransomware", "Disruptive Malware"],
    "budget_est_billion": 1.0
  }
];

export default function CyberPage() {
  const { data: cyberData, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/cyber', FALLBACK_DATA);

  return (
    <PageWrapper title="CYBER DOMAIN" subtitle="FIFTH DIMENSION WARFARE // NETWORK EXPLOITATION & PERSISTENCE" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4 px-4">SCRUBBING_BITSTREAM...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4">NETWORK_ERROR: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8">
        <div className="bg-[#00e5ff]/5 border border-[#00e5ff]/20 p-4 text-[#00e5ff] text-[10px] leading-relaxed uppercase relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 text-white/10 text-4xl animate-pulse">010101</div>
          <span className="font-black block mb-1 tracking-widest leading-none text-white">Advisory Level: Elevated</span>
          Persistent Advanced Threat (APT) activity detected across trans-continental fiber backbones. Critical infrastructure sectors (Energy, Finance) remain under sustained probing.
        </div>

        {cyberData && <CyberThreatFrontend capabilities={cyberData} />}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-4 border border-white/5 bg-[#0a0a0a]">
            <h3 className="text-xs font-bold text-white uppercase mb-3">Cyber-Kinetic Coupling</h3>
            <p className="text-[10px] text-white/40 leading-relaxed italic normal-case">
              Modern conflict initiation is typically preceded by wide-scale CNE (Computer Network Exploitation) to degrade C2 and air-defense connectivity.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
