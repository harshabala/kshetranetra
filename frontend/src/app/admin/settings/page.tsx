'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function AdminSettings() {
  return (
    <PageWrapper title="SYSTEM SETTINGS" subtitle="GLOBAL PARAMETERS & API CONFIGURATION">
      <div className="max-w-3xl mx-auto space-y-12 pb-20">
        <section className="space-y-6">
          <h3 className="text-xs font-black text-[#00e5ff] uppercase tracking-widest border-b border-[#00e5ff]/20 pb-2">API Configuration</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center group">
              <label className="text-[11px] text-gray-400 font-mono uppercase">Primary LLM Provider</label>
              <select className="bg-black/40 border border-white/10 text-white font-mono text-[11px] p-2 focus:border-[#00e5ff]">
                <option>OpenAI GPT-4o</option>
                <option>Anthropic Claude 3.5</option>
                <option>Local Ollama / Llama3</option>
              </select>
            </div>
            <div className="flex justify-between items-center">
              <label className="text-[11px] text-gray-400 font-mono uppercase">Context Window (Tokens)</label>
              <input type="number" defaultValue={32768} className="bg-black/40 border border-white/10 text-white font-mono text-[11px] p-2 w-32 focus:border-[#00e5ff]" />
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-xs font-black text-[#ffbf00] uppercase tracking-widest border-b border-[#ffbf00]/20 pb-2">Simulation Limits</h3>
          <div className="space-y-4">
             <div className="flex justify-between items-center">
                <label className="text-[11px] text-gray-400 font-mono uppercase">Max Concurrent Actors</label>
                <input type="range" className="w-48 appearance-none bg-white/5 h-1 rounded" />
             </div>
             <div className="flex justify-between items-center">
                <label className="text-[11px] text-gray-400 font-mono uppercase">Tick Rate (Hz)</label>
                <input type="number" defaultValue={60} className="bg-black/40 border border-white/10 text-white font-mono text-[11px] p-2 w-32 focus:border-[#ffbf00]" />
             </div>
          </div>
        </section>

        <button className="w-full py-4 bg-[#00ff41]/10 border border-[#00ff41]/30 text-[#00ff41] text-xs font-black uppercase tracking-widest hover:bg-[#00ff41]/20 transition-all font-mono">
           Commit Configuration Overrides
        </button>
      </div>
    </PageWrapper>
  );
}
