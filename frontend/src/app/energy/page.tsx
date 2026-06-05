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
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(regions || []).map((r) => (
            <div key={r.name} className="hud-panel p-6 border border-white/5 bg-black/40 space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[9px] text-gray-500 font-black uppercase tracking-widest">{r.name}</span>
                <span className={`text-[9px] font-black px-1.5 py-0.5 border ${
                  r.status === 'Critical' ? 'text-[#ff0040] border-[#ff0040]/30 animate-pulse' : 
                  r.status === 'Strained' ? 'text-[#ffbf00] border-[#ffbf00]/30' : 'text-[#00ff41] border-[#00ff41]/30'
                }`}>{r.status}</span>
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-white/40">Throughput</span>
                    <span className="text-white">{Math.round(r.capacity * 100)}%</span>
                 </div>
                 <div className="h-1 bg-white/5">
                    <div className={`h-full transition-all duration-1000 ${
                      r.capacity < 0.3 ? 'bg-[#ff0040]' : r.capacity < 0.7 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                    }`} style={{ width: `${r.capacity * 100}%` }} />
                 </div>
              </div>
              <div className="text-[10px] text-white/20 font-mono italic">Telemetry: {r.frequency}</div>
            </div>
          ))}
        </div>

        <div className="hud-panel p-8 bg-black/60 border border-white/5">
           <div className="text-[10px] text-[#00e5ff] font-black tracking-widest uppercase mb-6 text-center">Strategic Pipeline Map - Operational Overlay Pending</div>
           <div className="h-[400px] flex items-center justify-center border border-white/5 bg-white/5 rounded italic text-gray-600">
              [ENERGY FLOW VISUALIZATION COMPONENT]
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
