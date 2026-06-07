'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface BalanceItem {
  code: string;
  name: string;
  budget: number;
  gdp_pct: number;
  personnel: number;
}

export default function MilitaryBalancePage() {
  const { data: balance, loading, error, apiError, isDemoData } = useApiData<BalanceItem[]>('/api/military-balance', []);

  // Sort by budget descending
  const sortedBalance = [...(balance || [])].sort((a, b) => b.budget - a.budget);

  return (
    <PageWrapper title="GLOBAL MILITARY BALANCE" subtitle="DEFENSE EXPENDITURE // GDP COMPARISON // ACTIVE PERSONNEL STRENGTH" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-sunset-soft animate-pulse font-mono py-2 uppercase text-[10px]">RECONCILING_FISCAL_REPORTS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[10px]">ACCOUNTING_LINK_FAILURE: {error}</div>}

        <div className="hud-panel overflow-x-auto">
          <table className="w-full text-left font-mono">
            <thead>
              <tr className="border-b border-hairline text-[10px] text-body-mid uppercase tracking-caption-mono-sm bg-white/2">
                <th className="p-4">Nation</th>
                <th className="p-4 text-right">Budget (USD B)</th>
                <th className="p-4 text-right">% of GDP</th>
                <th className="p-4 text-right">Personnel</th>
                <th className="p-4">Fiscal Strength</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sortedBalance.map((item) => (
                <tr key={item.code} className="text-xs hover:bg-canvas-soft transition-colors group">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent-sunset"></span>
                      <span className="font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-sunset-soft">
                        {item.name}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-right text-ink/80">${item.budget}B</td>
                  <td className="p-4 text-right font-normal ${item.gdp_pct > 3 ? 'text-hostile/80' : 'text-ink/80'}">{item.gdp_pct}%</td>
                  <td className="p-4 text-right text-ink/60">{item.personnel.toLocaleString()}</td>
                  <td className="p-4">
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden max-w-[120px]">
                      <div 
                        className="h-full bg-accent-sunset/40" 
                        style={{ width: `${Math.min((item.budget / 900) * 100, 100)}%` }} 
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="bg-accent-sunset/5 border border-accent-sunset/20 p-6 rounded-sm">
              <h4 className="text-[10px] font-normal text-accent-sunset-soft uppercase tracking-caption-mono-sm mb-2">Fiscal Allocation Note</h4>
              <p className="text-[10px] text-body-mid leading-relaxed italic">
                 Global defense spending has reached a new record high. The pivot towards long-range precision fires, autonomous systems, and nuclear modernization is consuming an increasing share of national budgets. Personnel costs remain the primary drain on operational readiness for Western nations, while Indo-Pacific powers are prioritizing mass and naval expansion.
              </p>
           </div>
           <div className="bg-blue-500/5 border border-hairline p-6 rounded-sm">
              <h4 className="text-[10px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-2">Data Source Verification</h4>
              <p className="text-[10px] text-body-mid leading-relaxed italic">
                 Expenditure data is cross-referenced with SIPRI, IISS Military Balance, and official state budget publications. Gaps in reported data for Non-ME countries are filled with AI-driven economic modeling based on procurement observable patterns and satellite-derived industrial activity metrics.
              </p>
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
