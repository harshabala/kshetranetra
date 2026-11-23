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
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[11px]">REPLENISHING_SUPPLY_NODES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">LOGISTICS_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(logistics?.stockpiles || {}).map(([key, value]) => (
            <div key={key} className="bg-white/5 border border-hairline p-4 rounded-sm text-center group hover:border-hairline transition-all">
              <div className="text-[11px] text-body-mid uppercase font-normal mb-1">{key.replace('_', ' ')}</div>
              <div className="text-xl font-normal text-ink font-mono">{value}D</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="hud-panel p-6 space-y-6">
              <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm border-b border-hairline pb-2">Active Supply Corridors</h3>
              <div className="space-y-4">
                {(logistics?.supply_lines || []).map((line, i) => (
                  <div key={i} className="flex flex-col md:flex-row justify-between gap-4 p-4 border border-hairline bg-white/2 hover:bg-canvas-soft transition-all group">
                    <div className="flex-1">
                       <div className="flex items-center gap-3 mb-1">
                          <span className="text-sm font-normal text-ink uppercase italic">{line.from}</span>
                          <span className="text-ink/20">→</span>
                          <span className="text-sm font-normal text-ink uppercase italic">{line.to}</span>
                       </div>
                       <div className="text-[11px] text-body-mid font-mono uppercase">Carrying: {line.carrying}</div>
                    </div>
                    <div className="md:w-48 shrink-0 space-y-2">
                       <div className="flex justify-between text-[11px] font-normal uppercase">
                          <span className="text-body-mid uppercase">Capacity</span>
                          <span className={line.status === 'cut' ? 'text-hostile' : 'text-ink'}>{line.capacity_pct}%</span>
                       </div>
                       <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-1000 ${ line.status === 'active' ? 'bg-accent-breeze' : line.status === 'threatened' ? 'bg-accent-sunset' : 'bg-hostile' }`} style={{ width: `${line.capacity_pct}%` }} />
                       </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="hud-panel p-6 space-y-4">
               <h3 className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm leading-none">Resupply Schedule</h3>
               <div className="space-y-4">
                  {(logistics?.resupply_schedule || []).map((item, i) => (
                    <div key={i} className="flex gap-4 border-b border-hairline pb-4">
                       <div className="w-10 text-[11px] font-normal text-ink font-mono leading-none">{item.date}</div>
                       <div className="flex-1">
                          <div className="text-[11px] font-normal text-ink uppercase mb-0.5">{item.type}</div>
                          <div className="text-[11px] text-body-mid uppercase font-mono">{item.quantity} // {item.status}</div>
                       </div>
                    </div>
                  ))}
               </div>
            </div>

            <div className="bg-accent-breeze/5 border border-accent-breeze/20 p-6 rounded-sm">
               <h4 className="text-[11px] font-normal text-ink uppercase tracking-caption-mono-sm mb-2">Sustainment Assessment</h4>
               <p className="text-[11px] text-body-mid leading-relaxed italic">
                 Logistics is the ultimate arbiter of operational success. Current consumption patterns indicate critical medical shortages within 120 hours if airdrops are not prioritized. The cut corridor near FOB Delta has induced a 15% readiness drop in heavy equipment due to lack of spare parts. Recommend surging multi-modal resupply to vulnerable sectors.
               </p>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
