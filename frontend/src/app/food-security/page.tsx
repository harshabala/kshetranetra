'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_REGIONS = [
  { name: 'East African Buffer', status: 'Crisis', caloric_index: 0.38, grain_reserve: '12 Days' },
  { name: 'Central Asian Grain Belt', status: 'Strained', caloric_index: 0.72, grain_reserve: '45 Days' },
  { name: 'South American Soy Corridor', status: 'Stable', caloric_index: 0.94, grain_reserve: '180 Days' },
  { name: 'North American Breadbasket', status: 'Stable', caloric_index: 0.98, grain_reserve: '220 Days' }
];

export default function FoodSecurityPage() {
  const { data: regions, loading, error, apiError, isDemoData } = useApiData('/api/infrastructure', FALLBACK_REGIONS);

  return (
    <PageWrapper title="FOOD SECURITY" subtitle="GLOBAL CALORIC STABILITY & GRAIN RESERVE TRACKING" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(regions || []).map((r) => (
            <div key={r.name} className="hud-panel p-6 border border-white/5 bg-black/40 space-y-4">
              <div className="flex justify-between items-start">
                <span className="text-[9px] text-gray-500 font-black uppercase tracking-widest leading-none">{r.name}</span>
                <span className={`text-[9px] font-black px-2 py-0.5 border ${
                  r.status === 'Crisis' ? 'text-[#ff0040] border-[#ff0040]/30 animate-pulse' : 
                  r.status === 'Strained' ? 'text-[#ffbf00] border-[#ffbf00]/30' : 'text-[#00ff41] border-[#00ff41]/30'
                }`}>{r.status}</span>
              </div>
              <div className="space-y-3">
                 <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-gray-400">Yield Index</span>
                    <span className="text-white font-bold">{Math.round(r.caloric_index * 100)}%</span>
                 </div>
                 <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-1000 ${
                      r.caloric_index < 0.5 ? 'bg-[#ff0040]' : r.caloric_index < 0.8 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                    }`} style={{ width: `${r.caloric_index * 100}%` }} />
                 </div>
              </div>
              <div className="text-[10px] text-white/30 font-mono italic">Reserve: {r.grain_reserve}</div>
            </div>
          ))}
        </div>

        <div className="p-6 bg-[#ffbf00]/5 border border-[#ffbf00]/20 font-mono">
           <h4 className="text-[10px] text-[#ffbf00] font-black uppercase mb-4 tracking-tighter">// CLIMATE-KINETIC CORRELATION</h4>
           <p className="text-[11px] text-gray-400 leading-relaxed italic">
              Regional instability in the East African Buffer is positively correlated with prolonged drought conditions. Caloric deficits are currently exceeding humanitarian aid delivery capacity by 214%.
           </p>
        </div>
      </div>
    </PageWrapper>
  );
}
