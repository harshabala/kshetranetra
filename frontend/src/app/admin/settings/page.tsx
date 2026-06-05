'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {
  llm_provider: 'OpenAI GPT-4o',
  providers: ['OpenAI GPT-4o', 'Anthropic Claude 3.5', 'Local Ollama / Llama3'],
  context_window: 32768,
  tick_rate: 60,
};

export default function AdminSettings() {
  const { data, loading, error, apiError, isDemoData } = useApiData('/api/settings', FALLBACK_DATA);

  return (
    <PageWrapper title="SYSTEM SETTINGS" subtitle="GLOBAL PARAMETERS & API CONFIGURATION" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-3xl mx-auto space-y-12 pb-20">
        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
        <section className="space-y-6">
          <h3 className="text-xs font-black text-[#00e5ff] uppercase tracking-widest border-b border-[#00e5ff]/20 pb-2">API Configuration</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center group">
              <label className="text-[11px] text-gray-400 font-mono uppercase">Primary LLM Provider</label>
              <select defaultValue={data?.llm_provider ?? FALLBACK_DATA.llm_provider} className="bg-black/40 border border-white/10 text-white font-mono text-[11px] p-2 focus:border-[#00e5ff]">
                {(data?.providers ?? FALLBACK_DATA.providers).map((p: string) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-between items-center">
              <label className="text-[11px] text-gray-400 font-mono uppercase">Context Window (Tokens)</label>
              <input type="number" defaultValue={data?.context_window ?? FALLBACK_DATA.context_window} className="bg-black/40 border border-white/10 text-white font-mono text-[11px] p-2 w-32 focus:border-[#00e5ff]" />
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
                <input type="number" defaultValue={data?.tick_rate ?? FALLBACK_DATA.tick_rate} className="bg-black/40 border border-white/10 text-white font-mono text-[11px] p-2 w-32 focus:border-[#ffbf00]" />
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
