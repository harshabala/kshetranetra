'use client';

import React from 'react';
import SupplyChainPanel from '@/components/SupplyChainPanel';

const SUPPLY_CHAIN_DATA = [
  { id: "USA", name: "United States", budget: 877000000000, indigenous_capability: 95, top_suppliers: ["Domestic"] },
  { id: "CHN", name: "China", budget: 292000000000, indigenous_capability: 85, top_suppliers: ["Domestic", "RUS"] },
  { id: "RUS", name: "Russia", budget: 86400000000, indigenous_capability: 80, top_suppliers: ["Domestic", "CHN", "IRN"] },
  { id: "IND", name: "India", budget: 81400000000, indigenous_capability: 60, top_suppliers: ["RUS", "FRA", "USA", "Domestic"] },
  { id: "ISR", name: "Israel", budget: 23400000000, indigenous_capability: 85, top_suppliers: ["USA", "Domestic", "GER"] },
  { id: "PAK", name: "Pakistan", budget: 10300000000, indigenous_capability: 30, top_suppliers: ["CHN", "USA", "TUR"] },
  { id: "GBR", name: "United Kingdom", budget: 68500000000, indigenous_capability: 75, top_suppliers: ["Domestic", "USA", "EU"] },
  { id: "FRA", name: "France", budget: 53600000000, indigenous_capability: 90, top_suppliers: ["Domestic", "EU", "USA"] }
];

export default function SupplyChainsPage() {
  const totalBudget = SUPPLY_CHAIN_DATA.reduce((acc, curr) => acc + curr.budget, 0);
  const avgIndigenous = Math.round(SUPPLY_CHAIN_DATA.reduce((acc, curr) => acc + curr.indigenous_capability, 0) / SUPPLY_CHAIN_DATA.length);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="border-b border-white/10 pb-6">
          <h1 className="text-3xl font-bold text-white mb-4 tracking-wider">DEFENSE SUPPLY CHAINS</h1>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/5 p-4 rounded border border-white/10">
              <div className="text-sm text-gray-400 mb-1">TOTAL BUDGET</div>
              <div className="text-xl font-bold text-white">${(totalBudget / 1e9).toFixed(1)}B</div>
            </div>
            <div className="bg-white/5 p-4 rounded border border-white/10">
              <div className="text-sm text-gray-400 mb-1">AVG INDIGENOUS CAPABILITY</div>
              <div className="text-xl font-bold text-white">{avgIndigenous}%</div>
            </div>
            <div className="bg-white/5 p-4 rounded border border-white/10">
              <div className="text-sm text-gray-400 mb-1">TRACKED COUNTRIES</div>
              <div className="text-xl font-bold text-white">{SUPPLY_CHAIN_DATA.length}</div>
            </div>
          </div>
        </header>

        <section>
          <SupplyChainPanel data={SUPPLY_CHAIN_DATA} />
        </section>
      </div>
    </div>
  );
}
