'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import ConflictImpactAnalysis from '@/components/ConflictImpactAnalysis';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_IMPACTS: any[] = [];

export default function ImpactPage() {
  const { data: impacts, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/active-conflicts', FALLBACK_IMPACTS);

  return (
    <div className="min-h-screen bg-hud-bg p-8 font-mono">
      {loading && <div className="text-hud-green animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hud-red font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 text-hud-amber">
        <header className="border-b border-hud-amber/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic text-white">
              Strategic <span className="text-hud-amber">Impact</span>
            </h1>
            <p className="text-hud-amber/60 text-sm mt-2">
              COLLATERAL INFRASTRUCTURE & MACRO-ECONOMIC RISK ASSESSMENT
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Assessment Confidence</div>
            <div className="text-white text-xl font-bold font-mono">82% (SIGINT-VERIFIED)</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-white/10 text-[10px] uppercase text-white/60 leading-relaxed italic">
            <span className="text-hud-amber font-bold block mb-1 underline">Economic Cascades</span>
            Sanctions on dual-use commodities have triggered 400% price surges in regional fertilizer markets. Impact on the 2025 harvest cycle in the Global South is currently modeled as "Severe."
          </div>
          <div className="p-4 bg-hud-red/5 border border-hud-red/20 text-[10px] uppercase text-hud-red leading-relaxed italic">
            <span className="font-bold block mb-1 underline">Humanitarian Saturation</span>
            Transit hubs in Poland and Egypt are at 92% capacity. Non-state aid organizations are reporting systemic fuel shortages preventing remote-node resupply.
          </div>
        </div>

        <ConflictImpactAnalysis />

        <div className="pt-8 border-t border-white/5 flex items-center justify-between">
          <div className="text-[10px] text-white/20 uppercase tracking-tighter italic">Last Batch Update: 2024-05-21 18:44:12Z</div>
          <div className="text-hud-amber bg-hud-amber/5 px-2 py-1 text-[9px] font-bold border border-hud-amber/20 uppercase">Classified Report 449-B</div>
        </div>
      </div>
    </div>
  );
}
