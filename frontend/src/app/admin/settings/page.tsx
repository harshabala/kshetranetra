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
        {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
        <section className="space-y-6">
          <h3 className="text-xs font-normal text-accent-twilight uppercase tracking-caption-mono-sm border-b border-accent-twilight/20 pb-2">API Configuration</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center group">
              <label htmlFor="admin-llm-provider" className="text-[11px] text-body font-mono uppercase">Primary LLM Provider</label>
              <select id="admin-llm-provider" defaultValue={data?.llm_provider ?? FALLBACK_DATA.llm_provider} className="bg-canvas-soft/40 border border-hairline text-ink font-mono text-[11px] p-2 focus:border-accent-twilight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze">
                {(data?.providers ?? FALLBACK_DATA.providers).map((p: string) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-between items-center">
              <label htmlFor="admin-context-window" className="text-[11px] text-body font-mono uppercase">Context Window (Tokens)</label>
              <input id="admin-context-window" type="number" defaultValue={data?.context_window ?? FALLBACK_DATA.context_window} className="bg-canvas-soft/40 border border-hairline text-ink font-mono text-[11px] p-2 w-32 focus:border-accent-twilight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" />
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h3 className="text-xs font-normal text-accent-sunset uppercase tracking-caption-mono-sm border-b border-accent-sunset/20 pb-2">Simulation Limits</h3>
          <div className="space-y-4">
             <div className="flex justify-between items-center">
                <label htmlFor="admin-max-actors" className="text-[11px] text-body font-mono uppercase">Max Concurrent Actors</label>
                <input id="admin-max-actors" type="range" className="w-48 appearance-none bg-white/5 h-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" />
             </div>
             <div className="flex justify-between items-center">
                <label htmlFor="admin-tick-rate" className="text-[11px] text-body font-mono uppercase">Tick Rate (Hz)</label>
                <input id="admin-tick-rate" type="number" defaultValue={data?.tick_rate ?? FALLBACK_DATA.tick_rate} className="bg-canvas-soft/40 border border-hairline text-ink font-mono text-[11px] p-2 w-32 focus:border-accent-sunset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" />
             </div>
          </div>
        </section>

        <button className="w-full py-4 bg-canvas-soft border border-hairline text-ink text-xs font-normal uppercase tracking-caption-mono-sm hover:bg-canvas-soft transition-all font-mono">
           Commit Configuration Overrides
        </button>
      </div>
    </PageWrapper>
  );
}
