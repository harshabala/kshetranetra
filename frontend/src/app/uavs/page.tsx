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
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">POLLING_UNMANNED_ASSETS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">UAV_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(uavs || []).map((u, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 hover:border-accent-breeze/30 transition-all group">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                    {u.name}
                  </h3>
                  <div className="text-[11px] text-body-mid font-mono uppercase">
                    {u.country} // {u.manufacturer}
                  </div>
                </div>
                {u.combat_proven && (
                  <span className="px-1.5 py-0.5 border border-accent-breeze/30 text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm">
                    Combat Proven
                  </span>
                )}
              </div>

              <div className="space-y-1">
                 <div className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">Primary Role</div>
                 <div className="text-[11px] text-ink font-mono uppercase">{u.role}</div>
              </div>

              <p className="text-[11px] text-ink/60 leading-relaxed italic">
                {u.description}
              </p>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline">
                <div>
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Range</div>
                  <div className="text-sm font-normal text-ink">{u.range_km} KM</div>
                </div>
                <div>
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Endurance</div>
                  <div className="text-sm font-normal text-ink">{u.endurance_hr} HRS</div>
                </div>
                <div>
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Payload</div>
                  <div className="text-sm font-normal text-ink">{u.payload_kg} KG</div>
                </div>
                <div>
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Status</div>
                  <div className="text-sm font-normal text-accent-breeze">{u.status}</div>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-ink/20 uppercase font-mono">Classification</span>
                <span className="text-ink/60 font-mono uppercase">{u.type}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-cyan-400/5 border border-accent-breeze/20 p-6 rounded-sm flex gap-6 items-center">
            <div className="w-12 h-12 border-2 border-accent-breeze/20 flex items-center justify-center shrink-0">
                <div className="w-6 h-6 bg-cyan-400 animate-pulse rounded-full opacity-20" />
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-1">Asymmetric Attrition Vector</h4>
              <p className="text-[11px] text-accent-breeze/70 leading-relaxed italic">
                Low-cost loitering munitions and tactical UAVs are fundamentally reshaping the attrition curves of modern conflict. Fleet scalability and industrial production capacity for attritable unmanned systems is now a primary strategic metric.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
