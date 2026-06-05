'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface SupplyLine {
  from: string;
  to: string;
  status: 'active' | 'threatened' | 'cut';
  carrying: string;
  capacity_pct: number;
}

interface LogisticsData {
  supply_lines: SupplyLine[];
  stockpiles: Record<string, number>;
  consumption_rate: Record<string, number>;
  resupply_schedule: { date: string; type: string; quantity: string; status: string }[];
}

export default function LogisticsPage() {
  const { data: logistics, loading, error, apiError, isDemoData } = useApiData<LogisticsData>('/api/logistics/operational', {} as LogisticsData);

  return (
    <PageWrapper title="OPERATIONAL LOGISTICS" subtitle="SUPPLY LINE TRACKING // STOCKPILE MANAGEMENT // FORCE SUSTAINMENT" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-[#00ff41] animate-pulse font-mono py-2 uppercase text-[10px]">REPLENISHING_SUPPLY_NODES...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">LOGISTICS_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(logistics?.stockpiles || {}).map(([key, value]) => (
            <div key={key} className="bg-white/5 border border-white/10 p-4 rounded-lg text-center group hover:border-[#00ff41]/30 transition-all">
              <div className="text-[8px] text-white/30 uppercase font-black mb-1">{key.replace('_', ' ')}</div>
              <div className="text-xl font-black text-[#00ff41] font-mono">{value}D</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="hud-panel p-6 space-y-6">
              <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] border-b border-white/5 pb-2">Active Supply Corridors</h3>
              <div className="space-y-4">
                {(logistics?.supply_lines || []).map((line, i) => (
                  <div key={i} className="flex flex-col md:flex-row justify-between gap-4 p-4 border border-white/5 bg-white/2 hover:bg-white/5 transition-all group">
                    <div className="flex-1">
                       <div className="flex items-center gap-3 mb-1">
                          <span className="text-sm font-black text-white uppercase italic">{line.from}</span>
                          <span className="text-white/20">→</span>
                          <span className="text-sm font-black text-white uppercase italic">{line.to}</span>
                       </div>
                       <div className="text-[9px] text-white/40 font-mono uppercase">Carrying: {line.carrying}</div>
                    </div>
                    <div className="md:w-48 shrink-0 space-y-2">
                       <div className="flex justify-between text-[8px] font-black uppercase">
                          <span className="text-white/30 uppercase">Capacity</span>
                          <span className={line.status === 'cut' ? 'text-red-500' : 'text-[#00ff41]'}>{line.capacity_pct}%</span>
                       </div>
                       <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-1000 ${
                            line.status === 'active' ? 'bg-[#00ff41]' : line.status === 'threatened' ? 'bg-[#ffbf00]' : 'bg-red-500'
                          }`} style={{ width: `${line.capacity_pct}%` }} />
                       </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="hud-panel p-6 space-y-4">
               <h3 className="text-[10px] font-black text-white/40 uppercase tracking-widest leading-none">Resupply Schedule</h3>
               <div className="space-y-4">
                  {(logistics?.resupply_schedule || []).map((item, i) => (
                    <div key={i} className="flex gap-4 border-b border-white/5 pb-4">
                       <div className="w-10 text-[10px] font-black text-[#00ff41] font-mono leading-none">{item.date}</div>
                       <div className="flex-1">
                          <div className="text-[10px] font-black text-white uppercase mb-0.5">{item.type}</div>
                          <div className="text-[8px] text-white/30 uppercase font-mono">{item.quantity} // {item.status}</div>
                       </div>
                    </div>
                  ))}
               </div>
            </div>

            <div className="bg-[#00ff41]/5 border border-[#00ff41]/20 p-6 rounded-lg">
               <h4 className="text-[10px] font-black text-[#00ff41] uppercase tracking-[0.2em] mb-2">Sustainment Assessment</h4>
               <p className="text-[10px] text-white/50 leading-relaxed italic">
                 Logistics is the ultimate arbiter of operational success. Current consumption patterns indicate critical medical shortages within 120 hours if airdrops are not prioritized. The cut corridor near FOB Delta has induced a 15% readiness drop in heavy equipment due to lack of spare parts. Recommend surging multi-modal resupply to vulnerable sectors.
               </p>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
