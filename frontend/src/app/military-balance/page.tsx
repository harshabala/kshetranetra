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
        {loading && <div className="text-yellow-400 animate-pulse font-mono py-2 uppercase text-[10px]">RECONCILING_FISCAL_REPORTS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">ACCOUNTING_LINK_FAILURE: {error}</div>}

        <div className="hud-panel overflow-x-auto">
          <table className="w-full text-left font-mono">
            <thead>
              <tr className="border-b border-white/10 text-[10px] text-white/40 uppercase tracking-widest bg-white/2">
                <th className="p-4">Nation</th>
                <th className="p-4 text-right">Budget (USD B)</th>
                <th className="p-4 text-right">% of GDP</th>
                <th className="p-4 text-right">Personnel</th>
                <th className="p-4">Fiscal Strength</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sortedBalance.map((item) => (
                <tr key={item.code} className="text-xs hover:bg-white/5 transition-colors group">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.4)]"></span>
                      <span className="font-black text-white italic tracking-tighter uppercase group-hover:text-yellow-400">
                        {item.name}
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-right text-white/80">${item.budget}B</td>
                  <td className="p-4 text-right font-bold ${item.gdp_pct > 3 ? 'text-red-500/80' : 'text-hud-green/80'}">{item.gdp_pct}%</td>
                  <td className="p-4 text-right text-white/60">{item.personnel.toLocaleString()}</td>
                  <td className="p-4">
                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden max-w-[120px]">
                      <div 
                        className="h-full bg-yellow-500/40 shadow-[0_0_8px_rgba(234,179,8,0.2)]" 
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
           <div className="bg-yellow-500/5 border border-yellow-500/20 p-6 rounded-lg">
              <h4 className="text-[10px] font-black text-yellow-500 uppercase tracking-[0.2em] mb-2">Fiscal Allocation Note</h4>
              <p className="text-[10px] text-white/50 leading-relaxed italic">
                 Global defense spending has reached a new record high. The pivot towards long-range precision fires, autonomous systems, and nuclear modernization is consuming an increasing share of national budgets. Personnel costs remain the primary drain on operational readiness for Western nations, while Indo-Pacific powers are prioritizing mass and naval expansion.
              </p>
           </div>
           <div className="bg-blue-500/5 border border-blue-500/20 p-6 rounded-lg">
              <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-2">Data Source Verification</h4>
              <p className="text-[10px] text-white/50 leading-relaxed italic">
                 Expenditure data is cross-referenced with SIPRI, IISS Military Balance, and official state budget publications. Gaps in reported data for Non-ME countries are filled with AI-driven economic modeling based on procurement observable patterns and satellite-derived industrial activity metrics.
              </p>
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
