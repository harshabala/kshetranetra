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
          <div className="bg-black/40 border border-white/5 rounded-lg overflow-hidden flex flex-col p-4">
             {loading && <div className="text-cyan-500 animate-pulse text-[10px] mb-2 uppercase">RETRIVING_FISCAL_INTELLIGENCE...</div>}
             {error && <div className="text-red-500 text-[10px] mb-2 uppercase">FISCAL_DATA_ERROR: {error}</div>}
             <div className="flex-1">
               <DefenseBudgetTimeline data={data && data.length > 0 ? data : undefined} />
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="hud-panel p-6">
            <h3 className="text-xs font-black text-white uppercase mb-4 tracking-widest border-l-2 border-[#00e5ff] pl-3">FISCAL TRENDS</h3>
            <p className="text-[10px] text-white/40 leading-relaxed italic">
              Defense spending across NATO members continues to trend toward the 2% GDP benchmark, driven by Eastern European security requirements.
            </p>
          </div>
          <div className="hud-panel p-6">
            <h3 className="text-xs font-black text-white uppercase mb-4 tracking-widest border-l-2 border-[#ffbf00] pl-3">RESEARCH & DEV</h3>
            <p className="text-[10px] text-white/40 leading-relaxed italic">
              Major powers are pivoting budgets toward asymmetric capabilities, hypersonic delivery systems, and sovereign AI infrastructures.
            </p>
          </div>
          <div className="hud-panel p-6">
            <h3 className="text-xs font-black text-white uppercase mb-4 tracking-widest border-l-2 border-[#ff0040] pl-3">DEBT IMPLICATIONS</h3>
            <p className="text-[10px] text-white/40 leading-relaxed italic">
              High debt-to-GDP ratios in several western economies may trigger procurement delays or capability trade-offs in the 2026-2030 cycle.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
