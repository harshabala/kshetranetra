'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Reserves {
  strategic_petroleum_reserve?: { value: number; unit: string; days_coverage: number };
  natural_gas?: { value: number; unit: string; rank: number };
  natural_gas_storage?: { value: number; unit: string; status: string };
  crude_oil?: { value: number; unit: string; rank: number };
  coal?: { value: number; unit: string; rank: number };
  rare_earth_minerals?: { status: string; global_share?: number; primary_source?: string; recent_discovery?: string };
  iron_ore?: { value: number; unit: string; rank: number };
  lithium?: { value: number; unit: string; rank: number };
  lng?: { value: number; unit: string; rank: number };
  lng_storage?: { value: number; unit: string };
}

interface CountryReserves {
  country: string;
  reserves: Reserves;
  energy_independence_index: number;
  vulnerability_score: number;
}

export default function ReservesPage() {
  const { data: countries, loading, error, apiError, isDemoData } = useApiData<CountryReserves[]>('/api/reserves', []);

  return (
    <PageWrapper title="STRATEGIC RESERVES" subtitle="GLOBALLY DISTRIBUTED RESOURCE BUFFER MONITORING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#ffbf00] animate-pulse font-mono py-4 px-4 uppercase text-xs">BUFFER_SYNC_IN_PROGRESS...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase text-xs">RESERVE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20 text-[#ffbf00]">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(countries || []).map((c, i) => (
            <div key={i} className={`p-6 border bg-[#111] space-y-6 hover:border-[#ffbf00]/30 transition-all ${
              c.vulnerability_score >= 7 ? 'border-[#ff0040]/30 shadow-lg shadow-[#ff0040]/5' : 'border-white/5'
            }`}>
              <div className="flex justify-between items-start">
                <span className="text-lg font-black text-white italic tracking-tighter">{c.country}</span>
                <span className={`text-[9px] font-black px-1.5 py-0.5 border ${
                  c.vulnerability_score >= 7 ? 'text-[#ff0040] border-[#ff0040]/30' : 'text-[#ffbf00] border-[#ffbf00]/30'
                }`}>VULNERABILITY: {c.vulnerability_score}/10</span>
              </div>

              <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-white italic tracking-tighter">{c.energy_independence_index.toFixed(1)}</span>
                  <span className="text-[10px] text-white/30 lowercase font-mono">Energy Independence Index</span>
                </div>

                <div className="space-y-3 pt-2 border-t border-white/5">
                  {Object.entries(c.reserves).map(([key, val]: [string, any]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-[10px] uppercase font-mono">
                        <span className="text-white/40">{key.replace(/_/g, ' ')}</span>
                        <span className="text-white font-bold">
                          {val.value !== undefined ? `${val.value} ${val.unit}` : val.status || 'N/A'}
                        </span>
                      </div>
                      {val.days_coverage && (
                        <div className="flex justify-between text-[9px] font-mono italic">
                          <span className="text-white/20">Coverage</span>
                          <span className="text-[#00ff41]">{val.days_coverage} Days</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-white/40 uppercase">Independence Level</span>
                    <span className={`font-black ${c.energy_independence_index < 4 ? 'text-[#ff0040] animate-pulse' : 'text-white'}`}>
                      {Math.round(c.energy_independence_index * 10)}%
                    </span>
                  </div>
                  <div className="h-1 bg-white/5 overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-1000 ${
                        c.energy_independence_index < 4 ? 'bg-[#ff0040]' :
                        c.energy_independence_index < 7 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                      }`}
                      style={{ width: `${c.energy_independence_index * 10}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <section className="p-6 bg-[#ffbf00]/5 border border-[#ffbf00]/20 space-y-4 rounded-lg">
          <h3 className="text-xs font-black text-[#ffbf00] uppercase tracking-widest leading-none font-mono">Resource Weaponization Advisory</h3>
          <p className="text-[10px] text-[#ffbf00]/70 leading-relaxed italic normal-case font-mono">
            Stockpile depletion in critical energy and mineral sectors is currently being used as a non-kinetic attrition vector. National independence levels indicate varying degrees of resilience to global supply chain disruptions.
          </p>
        </section>
      </div>
    </PageWrapper>
  );
}
