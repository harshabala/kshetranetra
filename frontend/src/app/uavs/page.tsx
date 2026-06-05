'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface UAV {
  name: string;
  country: string;
  country_code: string;
  type: string;
  manufacturer: string;
  role: string;
  range_km: number;
  endurance_hr: number;
  payload_kg: number;
  combat_proven: boolean;
  status: string;
  description: string;
}

export default function UAVsPage() {
  const { data: uavs, loading, error, apiError, isDemoData } = useApiData<UAV[]>('/api/uavs', []);

  return (
    <PageWrapper title="UAV FLEET STATUS" subtitle="UNMANNED AERIAL VEHICLE INVENTORY // OPERATIONAL ENDURANCE // PAYLOAD SPECS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-cyan-400 animate-pulse font-mono py-2 uppercase text-[10px]">POLLING_UNMANNED_ASSETS...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">UAV_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(uavs || []).map((u, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 hover:border-cyan-400/30 transition-all group">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-cyan-400 transition-colors">
                    {u.name}
                  </h3>
                  <div className="text-[10px] text-white/40 font-mono uppercase">
                    {u.country} // {u.manufacturer}
                  </div>
                </div>
                {u.combat_proven && (
                  <span className="px-1.5 py-0.5 border border-cyan-400/30 text-[8px] font-black text-cyan-400 uppercase tracking-widest">
                    Combat Proven
                  </span>
                )}
              </div>

              <div className="space-y-1">
                 <div className="text-[9px] text-white/40 uppercase font-bold tracking-widest">Primary Role</div>
                 <div className="text-[10px] text-white font-mono uppercase">{u.role}</div>
              </div>

              <p className="text-[10px] text-white/60 leading-relaxed italic">
                {u.description}
              </p>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/5">
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-bold mb-1">Range</div>
                  <div className="text-sm font-black text-white">{u.range_km} KM</div>
                </div>
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-bold mb-1">Endurance</div>
                  <div className="text-sm font-black text-white">{u.endurance_hr} HRS</div>
                </div>
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-bold mb-1">Payload</div>
                  <div className="text-sm font-black text-white">{u.payload_kg} KG</div>
                </div>
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-bold mb-1">Status</div>
                  <div className="text-sm font-black text-cyan-400">{u.status}</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px]">
                <span className="text-white/20 uppercase font-mono">Classification</span>
                <span className="text-white/60 font-mono uppercase">{u.type}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-cyan-400/5 border border-cyan-400/20 p-6 rounded-lg flex gap-6 items-center">
            <div className="w-12 h-12 border-2 border-cyan-400/20 flex items-center justify-center shrink-0">
                <div className="w-6 h-6 bg-cyan-400 animate-pulse rounded-full opacity-20" />
            </div>
            <div>
              <h4 className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.2em] mb-1">Asymmetric Attrition Vector</h4>
              <p className="text-[10px] text-cyan-400/70 leading-relaxed italic">
                Low-cost loitering munitions and tactical UAVs are fundamentally reshaping the attrition curves of modern conflict. Fleet scalability and industrial production capacity for attritable unmanned systems is now a primary strategic metric.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
