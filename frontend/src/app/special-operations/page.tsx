'use client';

import React from 'react';
import SpecOpsDeployment from '@/components/SpecOpsDeployment';

const groupsData = [
  {
    "id": "delta_force",
    "name": "1st SFOD-Delta",
    "country": "USA",
    "specialization": "Direct Action / CT",
    "status": "Deployed",
    "theaters": ["CENTCOM", "AFRICOM"],
    "covert_index": 0.95
  },
  {
    "id": "navy_seals_6",
    "name": "DEVGRU",
    "country": "USA",
    "specialization": "Maritime CT / Recce",
    "status": "Standby",
    "theaters": ["Global"],
    "covert_index": 0.98
  },
  {
    "id": "sas",
    "name": "Special Air Service",
    "country": "GBR",
    "specialization": "Deep Recce / Sabotage",
    "status": "Deployed",
    "theaters": ["EUROCOM", "INDOPACOM"],
    "covert_index": 0.94
  }
];

const paraData = [
  {
    "id": "wagner_remnants",
    "name": "Africa Corps",
    "country": "RUS",
    "operational_status": "High Activity",
    "locations": ["Mali", "Burkina Faso", "Libya"],
    "manpower_est": 5000,
    "funding_source": "Resource Extraction"
  },
  {
    "id": "frontier_services",
    "name": "Frontier Services Group",
    "country": "HKG/CHN",
    "operational_status": "Expansion",
    "locations": ["Sub-Saharan Africa", "BRI Corridors"],
    "manpower_est": 3000,
    "funding_source": "BRI Security"
  }
];

export default function SpecOpsPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8 text-[#00e5ff]">
        <header className="border-b border-[#00e5ff]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white">
              Covert <span className="text-[#00e5ff]">Operations</span>
            </h1>
            <p className="text-[#00e5ff]/60 text-sm mt-2">
              SHADOW WARFARE // TIER 1 & PARAMILITARY DEPLOYMENT TRACKER
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Operational Density</div>
            <div className="text-white text-xl font-bold font-mono">ENHANCED ACTIVITY</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <SpecOpsDeployment groups={groupsData} paramilitary={paraData} />
          </div>
          <div className="space-y-6">
            <section className="p-6 border border-white/10 bg-[#111]">
              <h4 className="text-xs font-bold text-white mb-4 tracking-widest leading-none uppercase">Deniability Protocol</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic normal-case">
                Units listed under "Paramilitary" often maintain plausible deniability links to state intelligence services. Their movements frequently correlate with strategic resource security and influence expansion in developing nations.
              </p>
            </section>
            
            <section className="p-6 border border-[#ffbf00]/30 bg-[#ffbf00]/5">
              <h4 className="text-xs font-bold text-[#ffbf00] mb-3 leading-none uppercase">Proxy Escalation Index</h4>
              <div className="text-4xl font-black text-white italic tracking-tighter">7.4</div>
              <div className="text-[9px] text-[#ffbf00]/70 mt-2 uppercase font-bold">High probability of clandestine conflict trigger in Sahel theater.</div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
