'use client'

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import { StrategicCalculator } from '@/components/StrategicCalculator';
import { AIAdvisor } from '@/components/AIAdvisor';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {
  nato_personnel: "3.4M PERSONNEL",
  csto_personnel: "1.2M PERSONNEL",
  nato_budget: "1124.5B",
  csto_budget: "109.0B",
  advisor_info: "Advisor uses heuristic modeling based on Lanchester's Square Law. Quality multipliers are derived from national defense spending and technological indices."
};

export default function CalculatorPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData<any>('/api/calculator', FALLBACK_DATA);

  return (
    <PageWrapper title="STRATEGIC FORCE CALCULATOR" subtitle="TACTICAL OPERATIONS AND COMBAT POWER MODELING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4">INITIALIZING_COMPUTE_NODE...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 space-y-8">
          <div className="bg-canvas-card p-4 border border-hairline rounded-sm">
            <h3 className="text-[11px] font-normal text-body-mid uppercase mb-4 py-1 px-2 border-l-2 border-accent-twilight bg-accent-twilight/5 tracking-caption-mono-sm">Primary Comparison: NATO vs CSTO (Simulated)</h3>
            <StrategicCalculator />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="p-6 bg-canvas-card border border-hairline rounded-sm flex flex-col justify-center">
                <span className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm mb-1">NATO Combined Force (Active)</span>
                <span className="text-2xl font-normal text-accent-twilight">{data?.nato_personnel || FALLBACK_DATA.nato_personnel}</span>
             </div>
             <div className="p-6 bg-canvas-card border border-hairline rounded-sm flex flex-col justify-center">
                <span className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm mb-1">CSTO Combined Force (Active)</span>
                <span className="text-2xl font-normal text-hostile">{data?.csto_personnel || FALLBACK_DATA.csto_personnel}</span>
             </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-[11px] font-normal text-body-mid uppercase flex items-center gap-2 tracking-caption-mono-sm">
            <span className="w-1.5 h-3 bg-accent-breeze" /> Strategic Advisor Interface
          </h3>
          <AIAdvisor />
          <div className="p-5 bg-canvas-card border border-hairline rounded-sm text-[11px] text-body-mid leading-relaxed uppercase font-mono">
            <span className="text-ink font-normal mr-2">ADVISOR_LOG:</span> 
            {data?.advisor_info || FALLBACK_DATA.advisor_info}
            <div className="mt-3 pt-3 border-t border-hairline text-[11px] text-ink/20">
              STABILITY: 98.4% | NODE: TRIDENT_V4
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
