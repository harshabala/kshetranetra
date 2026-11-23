'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import ConflictImpactAnalysis from '@/components/ConflictImpactAnalysis';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_IMPACTS: any[] = [];

export default function ImpactPage() {
  const { data: impacts, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/active-conflicts', FALLBACK_IMPACTS);

  return (
    <div className="min-h-screen bg-canvas p-8 font-mono">
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 text-accent-sunset">
        <header className="border-b border-accent-sunset/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-normal tracking-tighter uppercase italic text-ink">
              Strategic <span className="text-accent-sunset">Impact</span>
            </h1>
            <p className="text-accent-sunset/60 text-sm mt-2">
              COLLATERAL INFRASTRUCTURE & MACRO-ECONOMIC RISK ASSESSMENT
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-body-mid uppercase">Assessment Confidence</div>
            <div className="text-ink text-xl font-normal font-mono">82% (SIGINT-VERIFIED)</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-hairline text-[11px] uppercase text-ink/60 leading-relaxed italic">
            <span className="text-accent-sunset font-normal block mb-1 underline">Economic Cascades</span>
            Sanctions on dual-use commodities have triggered 400% price surges in regional fertilizer markets. Impact on the 2025 harvest cycle in the Global South is currently modeled as "Severe."
          </div>
          <div className="p-4 bg-hostile/5 border border-hostile/20 text-[11px] uppercase text-hostile leading-relaxed italic">
            <span className="font-normal block mb-1 underline">Humanitarian Saturation</span>
            Transit hubs in Poland and Egypt are at 92% capacity. Non-state aid organizations are reporting systemic fuel shortages preventing remote-node resupply.
          </div>
        </div>

        <ConflictImpactAnalysis />

        <div className="pt-8 border-t border-hairline flex items-center justify-between">
          <div className="text-[11px] text-ink/20 uppercase tracking-tighter italic">Last Batch Update: 2024-05-21 18:44:12Z</div>
          <div className="text-accent-sunset bg-canvas-soft px-2 py-1 text-[11px] font-normal border border-accent-sunset/20 uppercase">Classified Report 449-B</div>
        </div>
      </div>
    </div>
  );
}
