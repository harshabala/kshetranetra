'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_WATERSHEDS = [
  { name: 'Nile Basin', status: 'Conflict Risk', stress: 0.92, shared_by: ['ETH', 'EGY', 'SDN'] },
  { name: 'Indus River System', status: 'Tension', stress: 0.78, shared_by: ['IND', 'PAK'] },
  { name: 'Mekong Delta', status: 'Flow Reduced', stress: 0.84, shared_by: ['CHN', 'LAO', 'VNM', 'THA'] },
  { name: 'Colorado River', status: 'Depleting', stress: 0.65, shared_by: ['USA', 'MEX'] }
];

export default function WaterSecurityPage() {
  const { data: watersheds, loading, error, apiError, isDemoData } = useApiData('/api/infrastructure', FALLBACK_WATERSHEDS);

  return (
    <PageWrapper title="WATER SECURITY" subtitle="HYDRO-POLITICAL TENSION & AQUIFER STRESS MONITORING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(watersheds || []).map((w) => (
            <div key={w.name} className="hud-panel p-6 border border-white/5 bg-black/40 space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[9px] text-gray-500 font-black uppercase tracking-widest">{w.name}</span>
                <span className={`text-[9px] font-black px-2 py-0.5 border ${
                  w.stress > 0.8 ? 'text-[#ff0040] border-[#ff0040]/30 animate-pulse' : 
                  w.stress > 0.5 ? 'text-[#ffbf00] border-[#ffbf00]/30' : 'text-[#00ff41] border-[#00ff41]/30'
                }`}>{w.status.toUpperCase()}</span>
              </div>
              <div className="space-y-3">
                 <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-gray-400">Aquifer Stress</span>
                    <span className="text-white font-bold">{Math.round(w.stress * 100)}%</span>
                 </div>
                 <div className="h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5">
                    <div className={`h-full transition-all duration-1000 ${
                      w.stress > 0.8 ? 'bg-[#ff0040]' : w.stress > 0.5 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                    }`} style={{ width: `${w.stress * 100}%` }} />
                 </div>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                 {w.shared_by.map(c => (
                   <span key={c} className="text-[9px] px-1 bg-white/5 text-white/40 border border-white/10 rounded font-mono">{c}</span>
                 ))}
              </div>
            </div>
          ))}
        </div>

        <div className="hud-panel p-8 bg-black/40 border border-white/5 font-mono text-center">
           <div className="text-[10px] text-[#00e5ff] font-black tracking-widest uppercase mb-4">Hydro-Political Risk Matrix Overlay</div>
           <div className="h-[300px] border border-white/5 bg-white/5 rounded flex items-center justify-center italic text-gray-700">
              [WATERSHED STRESS VISUALIZATION COMPONENT]
           </div>
        </div>
      </div>
    </PageWrapper>
  );
}
