'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface HypersonicAsset {
  name: string;
  country: string;
  type: string;
  speed_mach: number;
  range_km: number;
  deployment_status: string;
  platform: string;
  key_capabilities: string[];
}

export default function HypersonicPage() {
  const { data: assets, loading, error, apiError, isDemoData } = useApiData<HypersonicAsset[]>('/api/hypersonic', []);

  return (
    <PageWrapper title="HYPERSONIC STRIKE ASSETS" subtitle="GLIDE VEHICLES // CRUISE MISSILES // KINETIC ENERGY DOMINANCE" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-hostile animate-pulse font-mono py-2 uppercase text-[11px]">TRACKING_HIGH_VELOCITY_SIGNATURES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">HYPERSONIC_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(assets || []).map((a, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-hostile/20 hover:border-hostile/50 transition-all group relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-hostile/5 rotate-45 transform pointer-events-none" />
              
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-hostile transition-colors">
                    {a.name}
                  </h3>
                  <div className="text-[11px] text-body-mid font-mono uppercase">
                    {a.country} // {a.type}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Max Speed</div>
                  <div className="text-sm font-normal text-hostile italic">MACH {a.speed_mach}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline">
                <div>
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Strike Range</div>
                  <div className="text-sm font-normal text-ink">{a.range_km.toLocaleString()} KM</div>
                </div>
                <div>
                  <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Status</div>
                  <div className={`text-[11px] font-normal uppercase ${a.deployment_status === 'Operational' ? 'text-ink' : 'text-accent-sunset'}`}>
                    {a.deployment_status}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                 <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Launch Platform</div>
                 <div className="text-[11px] text-ink/70 font-mono uppercase italic">{a.platform}</div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">Core Capabilities</div>
                <div className="flex flex-wrap gap-2">
                  {a.key_capabilities.map((cap, ci) => (
                    <span key={ci} className="px-2 py-0.5 bg-hostile/5 border border-hostile/10 rounded-sm text-[11px] text-body-mid uppercase italic font-normal">
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-hostile/5 border border-hostile/20 p-6 rounded-sm flex gap-8 items-start relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-hostile animate-pulse" />
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-normal text-hostile/20 italic font-mono tracking-tighter">REACT_TIME</div>
               <div className="text-xl font-normal text-hostile italic font-mono tracking-tighter">&lt; 300 SEC</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm mb-2">Compressing the Decisional Loop</h4>
              <p className="text-[11px] text-hostile/70 leading-relaxed italic">
                Hypersonic glide vehicles (HGVs) and cruise missiles (HCMs) represent a fundamental shift in strategic stability. Their ability to maneuver within the atmosphere at extreme velocities significantly reduces the reaction window for existing air and missile defense systems, forcing a transition toward automated, AI-driven interception protocols and directed energy point defense.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
