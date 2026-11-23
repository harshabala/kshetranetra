'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';
import { DefenseBudgetTimeline, CountryBudget } from '@/components/DefenseBudgetTimeline';

export default function DefenseBudgetPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData<CountryBudget[]>('/api/defense-budget', []);

  return (
    <PageWrapper 
      title="GLOBAL DEFENSE BUDGETS" 
      subtitle="STRATEGIC SPENDING ANALYSIS & ECONOMIC IMPACT TRACKING"
     isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-6 pb-20 font-mono">
        <div className="grid grid-cols-1 gap-6 h-[700px]">
          <div className="bg-canvas-soft/40 border border-hairline rounded-sm overflow-hidden flex flex-col p-4">
             {loading && <div className="text-accent-breeze animate-pulse text-[11px] mb-2 uppercase">RETRIVING_FISCAL_INTELLIGENCE...</div>}
             {error && <div className="text-hostile text-[11px] mb-2 uppercase">FISCAL_DATA_ERROR: {error}</div>}
             <div className="flex-1">
               <DefenseBudgetTimeline data={data && data.length > 0 ? data : undefined} />
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="hud-panel p-6">
            <h3 className="text-xs font-normal text-ink uppercase mb-4 tracking-caption-mono-sm border-l-2 border-accent-twilight pl-3">FISCAL TRENDS</h3>
            <p className="text-[11px] text-body-mid leading-relaxed italic">
              Defense spending across NATO members continues to trend toward the 2% GDP benchmark, driven by Eastern European security requirements.
            </p>
          </div>
          <div className="hud-panel p-6">
            <h3 className="text-xs font-normal text-ink uppercase mb-4 tracking-caption-mono-sm border-l-2 border-accent-sunset pl-3">RESEARCH & DEV</h3>
            <p className="text-[11px] text-body-mid leading-relaxed italic">
              Major powers are pivoting budgets toward asymmetric capabilities, hypersonic delivery systems, and sovereign AI infrastructures.
            </p>
          </div>
          <div className="hud-panel p-6">
            <h3 className="text-xs font-normal text-ink uppercase mb-4 tracking-caption-mono-sm border-l-2 border-hostile pl-3">DEBT IMPLICATIONS</h3>
            <p className="text-[11px] text-body-mid leading-relaxed italic">
              High debt-to-GDP ratios in several western economies may trigger procurement delays or capability trade-offs in the 2026-2030 cycle.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
