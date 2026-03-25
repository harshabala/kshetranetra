'use client';

import React from 'react';
import C2Hierarchy from '@/components/C2Hierarchy';

export default function CommandControlPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8 text-[#00ff41]">
        <header className="border-b border-[#00ff41]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white">
              C<span className="text-[#00ff41]">2</span> Systems
            </h1>
            <p className="text-[#00ff41]/60 text-sm mt-2">
              COMMAND & CONTROL TOPOLOGY // THEATER INTEGRATION STATUS
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Network Integrity</div>
            <div className="text-[#00ff41] text-xl font-bold font-mono">94% NOMINAL</div>
          </div>
        </header>

        <div className="p-4 bg-[#111] border-l-2 border-[#ffbf00] text-[#ffbf00] text-[10px] uppercase leading-relaxed italic">
          <span className="font-black block mb-1 tracking-widest leading-none">Theater Advisory</span>
          INDOPACOM command nodes are experiencing high-latency signal degradation due to suspected local jamming. Primary satellite links remain stable but secondary data-links are reverting to HF-ALE protocols.
        </div>

        <C2Hierarchy />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          <div className="p-4 border border-white/5 bg-[#0a0a0a]">
            <h3 className="text-xs font-bold text-white uppercase mb-3">Inter-Theater Relay</h3>
            <p className="text-[10px] text-white/40 leading-relaxed italic normal-case">
              Cross-command synchronization is maintained via MILSTAR and AEHF constellations. Global Situational Awareness is pushed every 120 seconds to all authorized theater terminals.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
