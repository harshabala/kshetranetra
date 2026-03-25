'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

const reserves = [
  { name: 'Strategic Petroleum Reserve (SPR-U)', volume: 6.4, unit: 'Billion BBL', saturation: 0.42, status: 'Refilling' },
  { name: 'Global Grain Reserve (EU-East)', volume: 124, unit: 'Metric MT', saturation: 0.18, status: 'Critical' },
  { name: 'Rare Earth Metals (RE-A)', volume: 450, unit: 'Metric KT', saturation: 0.88, status: 'Stable' },
  { name: 'Medical Stockpile (WHO-S)', volume: 2.1, unit: 'Billion Units', saturation: 0.65, status: 'Redeploying' },
  { name: 'Semiconductor Buffer (TWN-S)', volume: 14.5, unit: 'Million Chips', saturation: 0.08, status: 'Emergency' }
];

export default function ReservesPage() {
  return (
    <PageWrapper title="STRATEGIC RESERVES" subtitle="GLOBALLY DISTRIBUTED RESOURCE BUFFER MONITORING">
      <div className="max-w-7xl mx-auto space-y-8 pb-20 text-[#ffbf00]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {reserves.map((r, i) => (
            <div key={i} className={`p-6 border bg-[#111] space-y-6 hover:border-[#ffbf00]/30 transition-all ${
              r.saturation < 0.2 ? 'border-[#ff0040]/30 shadow-lg shadow-[#ff0040]/5' : 'border-white/5'
            }`}>
              <div className="flex justify-between items-start">
                <span className="text-[10px] text-white/40 font-black tracking-widest">{r.name}</span>
                <span className={`text-[9px] font-black px-1.5 py-0.5 border ${
                  r.status === 'Critical' || r.status === 'Emergency' ? 'text-[#ff0040] border-[#ff0040]/30' : 'text-[#ffbf00] border-[#ffbf00]/30'
                }`}>{r.status.toUpperCase()}</span>
              </div>

              <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white italic tracking-tighter">{r.volume}</span>
                  <span className="text-[10px] text-white/30 lowercase">{r.unit}</span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-white/40 font-bold">Saturation Level</span>
                    <span className={`font-black ${r.saturation < 0.2 ? 'text-[#ff0040] animate-pulse' : 'text-white'}`}>{Math.round(r.saturation * 100)}%</span>
                  </div>
                  <div className="h-2 bg-white/5 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${
                        r.saturation < 0.2 ? 'bg-[#ff0040]' :
                        r.saturation < 0.5 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                      }`}
                      style={{ width: `${r.saturation * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="text-[9px] text-white/20 italic border-t border-white/5 pt-4">
                Usage Burn Rate: {r.status === 'Emergency' ? '+14.2% / Week' : 'Stable'}
              </div>
            </div>
          ))}
        </div>

        <section className="p-6 bg-[#ffbf00]/5 border border-[#ffbf00]/20 space-y-4">
          <h3 className="text-xs font-black text-[#ffbf00] uppercase tracking-widest leading-none">Resource Weaponization Advisory</h3>
          <p className="text-[10px] text-[#ffbf00]/70 leading-relaxed italic normal-case">
            Stockpile depletion in critical grain and semiconductor sectors is currently being used as a non-kinetic attrition vector. Supply chains are failing to replenish at current burn rates.
          </p>
        </section>
      </div>
    </PageWrapper>
  );
}
