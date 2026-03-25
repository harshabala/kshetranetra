'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function AdminLogs() {
  return (
    <PageWrapper title="SYSTEM LOGS" subtitle="KERNEL AUDIT & EVENT STREAM">
      <div className="max-w-7xl mx-auto space-y-4 pb-20">
        <div className="flex justify-between items-center mb-6">
           <div className="flex gap-4">
              <span className="text-[10px] text-[#ff0040] font-black uppercase border border-[#ff0040]/30 px-2 py-0.5">Errors (2)</span>
              <span className="text-[10px] text-[#ffbf00] font-black uppercase border border-[#ffbf00]/30 px-2 py-0.5">Warnings (14)</span>
              <span className="text-[10px] text-[#00e5ff] font-black uppercase border border-[#00e5ff]/30 px-2 py-0.5">Info (481)</span>
           </div>
           <button className="text-[10px] text-white/40 hover:text-white font-mono uppercase font-black underline">Clear All</button>
        </div>

        <div className="bg-[#050505] border border-white/5 p-4 font-mono text-[10px] leading-relaxed space-y-1">
           <div className="text-gray-600"><span className="text-[#00ff41]">[2026-03-25 14:22:01]</span> <span className="text-white/60">INFO:</span> Initializing global scenario mapping...</div>
           <div className="text-gray-600"><span className="text-[#00ff41]">[2026-03-25 14:22:04]</span> <span className="text-white/60">INFO:</span> Connection established to PostGIS node alpha.</div>
           <div className="text-gray-600"><span className="text-[#ffbf00]">[2026-03-25 14:22:12]</span> <span className="text-[#ffbf00]">WARN:</span> Latency spike detected in LLM provider (Ollama). Retrying...</div>
           <div className="text-gray-600"><span className="text-[#ff0040]">[2026-03-25 14:22:15]</span> <span className="text-[#ff0040]">ERROR:</span> Failed to retrieve SIGINT overlay for theater 04. Access Denied.</div>
           <div className="text-gray-600"><span className="text-[#00ff41]">[2026-03-25 14:22:18]</span> <span className="text-white/60">INFO:</span> User "Alpha-1" initiated a manual override on escalation levels.</div>
           <div className="text-gray-800">[...] TERMINAL STREAM CONTINUES</div>
        </div>
      </div>
    </PageWrapper>
  );
}
