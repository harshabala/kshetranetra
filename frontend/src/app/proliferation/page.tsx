'use client';

import React from 'react';
import ProliferationMap from '@/components/ProliferationMap';

const proliferatorsData = [
  {
    "id": "v-12",
    "entity": "Classified State Entity",
    "origin": "Reserved",
    "primary_market": "Middle East / South Asia",
    "status": "High Frequency",
    "suspected_routes": ["Caspian Sea Relay", "Trans-Siberian Log"],
    "alert_level": "Critical"
  },
  {
    "id": "arms-x",
    "entity": "Black-Market Consortium",
    "origin": "Eastern Europe",
    "primary_market": "Sub-Saharan Africa",
    "status": "Opportunistic",
    "suspected_routes": ["Mediterranean Skip-Shipping"],
    "alert_level": "Medium"
  },
  {
    "id": "tech-pro",
    "entity": "Dual-Use Tech Broker",
    "origin": "East Asia",
    "primary_market": "Global (Sanctioned States)",
    "status": "Persistent",
    "suspected_routes": ["Free Trade Zone Re-labeling"],
    "alert_level": "High"
  }
];

export default function ProliferationPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8 text-[#ff0040]">
        <header className="border-b border-[#ff0040]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white text-white">
              Arms <span className="text-[#ff0040]">Proliferation</span>
            </h1>
            <p className="text-[#ff0040]/60 text-sm mt-2">
              ILLICIT TRADE MONITORING // END-USER CERTIFICATE (EUC) VALIDATION
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Global Alert Level</div>
            <div className="text-[#ff0040] text-xl font-bold font-mono">ELEVATED THREAT</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-white/10 text-[10px] uppercase text-white/60 leading-relaxed italic">
            <span className="text-[#ff0040] font-bold block mb-1">Enforcement Advisory</span>
            Current monitoring indicates a 14% increase in "dark-fleeting" activity within the Indian Ocean theater. Automated AIS tracking is being countered by sophisticated spoofing arrays.
          </div>
          <div className="p-4 bg-[#ffbf00]/5 border border-[#ffbf00]/20 text-[10px] uppercase text-[#ffbf00] leading-relaxed italic">
            <span className="font-bold block mb-1">Dual-Use Alert</span>
            High-precision CNC machines and carbon fiber precursors are being routed through shell corporations in neutral jurisdictions. Destination remains unconfirmed.
          </div>
        </div>

        <ProliferationMap proliferators={proliferatorsData as any} />

        <div className="pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest leading-none">Detection Methodology</h4>
            <p className="text-[10px] text-white/30 leading-relaxed italic normal-case">
              Data is aggregated from UN Security Council Panel of Experts reports, commercial satellite imagery, and maritime insurance claim discrepancies.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
