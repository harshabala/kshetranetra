'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_REGIONS = [
  { name: 'European Grid', status: 'Stable', capacity: 0.88, frequency: '50.01Hz' },
  { name: 'North American Interconnect', status: 'Strained', capacity: 0.62, frequency: '59.92Hz' },
  { name: 'Eurasian Pipeline Network', status: 'Critical', capacity: 0.24, frequency: 'N/A' },
  { name: 'Indo-Pacific LNG Flow', status: 'ELEVATED', capacity: 0.45, frequency: 'N/A' }
];

export default function EnergyPage() {
  const { data: regions, loading, error, apiError, isDemoData } = useApiData('/api/infrastructure', FALLBACK_REGIONS);

  return (
    <PageWrapper title="ENERGY INFRASTRUCTURE" subtitle="GLOBAL GRID STABILITY & PETROCHEMICAL FLOWS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(regions || []).map((r) => (
            <div key={r.name} className="hud-panel p-6 border border-hairline bg-canvas-soft/40 space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">{r.name}</span>
                <span className={`text-[11px] font-normal px-1.5 py-0.5 border ${ r.status === 'Critical' ? 'text-hostile border-hostile/30 animate-pulse' : r.status === 'Strained' ? 'text-accent-sunset border-accent-sunset/30' : 'text-ink border-hairline' }`}>{r.status}</span>
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-body-mid">Throughput</span>
                    <span className="text-ink">{Math.round(r.capacity * 100)}%</span>
                 </div>
                 <div className="h-1 bg-white/5">
                    <div className={`h-full transition-all duration-1000 ${ r.capacity < 0.3 ? 'bg-hostile' : r.capacity < 0.7 ? 'bg-accent-sunset' : 'bg-accent-breeze' }`} style={{ width: `${r.capacity * 100}%` }} />
                 </div>
              </div>
              <div className="text-[11px] text-ink/20 font-mono italic">Telemetry: {r.frequency}</div>
            </div>
          ))}
        </div>

        <div className="hud-panel p-8 bg-canvas-soft/60 border border-hairline">
           <div className="text-[11px] text-accent-twilight font-normal tracking-caption-mono-sm uppercase mb-6 text-center">Strategic Pipeline Map - Operational Overlay Pending</div>
           <div className="h-[400px] flex items-center justify-center border border-hairline bg-white/5 rounded italic text-body-mid">
              [ENERGY FLOW VISUALIZATION COMPONENT]
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
