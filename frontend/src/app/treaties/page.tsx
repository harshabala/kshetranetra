'use client';

import React from 'react';
import TreatyIntegrity from '@/components/TreatyIntegrity';

const treatiesData = [
  {
    "id": "npt",
    "name": "Non-Proliferation Treaty",
    "type": "Nuclear",
    "signatories": 191,
    "last_major_breach": "2024-03-12 (Suspected)",
    "integrity_score": 0.65,
    "key_nodes": ["IAEA", "P5 Security Council"]
  },
  {
    "id": "outer-space-treaty",
    "name": "Outer Space Treaty",
    "type": "Space",
    "signatories": 113,
    "last_major_breach": "2024-05-01 (ASAT Test)",
    "integrity_score": 0.48,
    "key_nodes": ["UNOOSA", "NASA / Roscosmos Liaison"]
  },
  {
    "id": "geneva-conventions",
    "name": "Geneva Conventions",
    "type": "Humanitarian",
    "signatories": 196,
    "last_major_breach": "Active (Theater Specific)",
    "integrity_score": 0.35,
    "key_nodes": ["ICRC", "ICC"]
  }
];

export default function TreatiesPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8 text-[#ffbf00]">
        <header className="border-b border-[#ffbf00]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white text-white">
              Diplomatic <span className="text-[#ffbf00]">Frameworks</span>
            </h1>
            <p className="text-[#ffbf00]/60 text-sm mt-2">
              GLOBAL TREATY MONITORING // MULTI-LATERAL EROSION TRACKING
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Consensus Index</div>
            <div className={`text-xl font-bold font-mono ${treatiesData.some(t => t.integrity_score < 0.5) ? 'text-[#ff0040]' : 'text-[#ffbf00]'}`}>
              SYSTEMIC FRICTION
            </div>
          </div>
        </header>

        <div className="bg-[#ffbf00]/5 border border-[#ffbf00]/20 p-4 text-[#ffbf00] text-[10px] leading-relaxed uppercase relative">
          <span className="font-black block mb-1 tracking-widest leading-none">Diplomatic Advisory</span>
          Multi-lateral agreements are experiencing high-fidelity erosion due to "gray zone" operations and non-kinetic warfare surfacing in domains (Space, Cyber) not adequately covered by legacy 20th-century frameworks.
        </div>

        <TreatyIntegrity treaties={treatiesData as any} />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          <div className="p-4 border border-white/5 bg-[#0a0a0a]">
            <h3 className="text-xs font-bold text-white uppercase mb-3">Verification Lag</h3>
            <p className="text-[10px] text-white/40 leading-relaxed italic normal-case">
              On-site inspections (IAEA / CWC) are currently delayed by 4-6 months in contested zones. Integrity scores are modified by satellite-based discrepancy analysis.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
