'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import NationalPowerIndex from '@/components/NationalPowerIndex';

const COUNTRIES = [
  { code: 'USA', name: 'United States', budget: 877, gdp: 25440, personnel: 1390000 },
  { code: 'CHN', name: 'China', budget: 292, gdp: 17960, personnel: 2185000 },
  { code: 'RUS', name: 'Russia', budget: 86, gdp: 2240, personnel: 1150000 },
  { code: 'IND', name: 'India', budget: 81, gdp: 3390, personnel: 1450000 },
  { code: 'SAU', name: 'Saudi Arabia', budget: 75, gdp: 1110, personnel: 227000 },
  { code: 'GBR', name: 'United Kingdom', budget: 68, gdp: 3070, personnel: 194000 },
  { code: 'DEU', name: 'Germany', budget: 55, gdp: 4070, personnel: 184000 },
  { code: 'FRA', name: 'France', budget: 53, gdp: 2780, personnel: 203000 },
  { code: 'JPN', name: 'Japan', budget: 46, gdp: 4230, personnel: 247000 },
  { code: 'KOR', name: 'South Korea', budget: 46, gdp: 1670, personnel: 555000 },
];

export default function MilitaryBalancePage() {
  return (
    <PageWrapper title="GLOBAL MILITARY BALANCE" subtitle="DEFENSE SPENDING, GDP RATIOS, AND PERSONNEL DISTRIBUTIONS">
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="hud-panel p-6 border border-[#00ff41]/20">
             <div className="text-[10px] text-[#00ff41]/60 uppercase mb-2">Total Global Spending</div>
             <div className="text-3xl font-bold text-white tracking-tight">$2.24T</div>
             <div className="text-[10px] text-kn-warning mt-2 uppercase">+3.7% FROM PREVIOUS YEAR</div>
          </div>
          <div className="hud-panel p-6 border border-[#00e5ff]/20">
             <div className="text-[10px] text-[#00e5ff]/60 uppercase mb-2">Active Personnel</div>
             <div className="text-3xl font-bold text-white tracking-tight">19.2M</div>
             <div className="text-[10px] text-gray-500 mt-2 uppercase">TOTAL ACROSS DISCLOSED ACTORS</div>
          </div>
          <div className="hud-panel p-6 border border-[#ffbf00]/20">
             <div className="text-[10px] text-[#ffbf00]/60 uppercase mb-2">Nuclear Powers</div>
             <div className="text-3xl font-bold text-white tracking-tight">9</div>
             <div className="text-[10px] text-[#ff0040] mt-2 uppercase">HIGH ALERT STATUS DETECTED</div>
          </div>
        </div>

        <div className="hud-panel p-8">
          <h2 className="text-white text-lg font-bold mb-8 uppercase tracking-widest border-l-2 border-[#00ff41] pl-4">Defense Spending vs GDP</h2>
          <div className="overflow-x-auto">
             <table className="w-full text-left font-mono text-sm border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-gray-500">
                    <th className="py-4 px-2 uppercase tracking-widest text-[10px]">Country</th>
                    <th className="py-4 px-2 uppercase tracking-widest text-[10px]">Budget (BND)</th>
                    <th className="py-4 px-2 uppercase tracking-widest text-[10px]">GDP (BND)</th>
                    <th className="py-4 px-2 uppercase tracking-widest text-[10px]">% OF GDP</th>
                    <th className="py-4 px-2 uppercase tracking-widest text-[10px]">Intensity</th>
                  </tr>
                </thead>
                <tbody>
                  {COUNTRIES.map(c => {
                    const ratio = (c.budget / c.gdp) * 100;
                    return (
                      <tr key={c.code} className="border-b border-white/5 hover:bg-white/[0.02] transition">
                        <td className="py-4 px-2 text-white font-bold">{c.name}</td>
                        <td className="py-4 px-2 text-kn-info">${c.budget}B</td>
                        <td className="py-4 px-2 text-gray-400">${c.gdp}B</td>
                        <td className="py-4 px-2 text-kn-friendly">{ratio.toFixed(1)}%</td>
                        <td className="py-4 px-2">
                           <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden max-w-[100px]">
                              <div 
                                className={`h-full ${ratio > 3 ? 'bg-[#ff0040]' : ratio > 2 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'}`} 
                                style={{ width: `${Math.min(ratio * 10, 100)}%` }} 
                              />
                           </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
             </table>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
