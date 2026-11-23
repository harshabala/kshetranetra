'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface DEWSystem {
  name: string;
  country: string;
  type: string;
  power_kw: number | null;
  primary_role: string;
  status: string;
  platform?: string;
  cost_per_shot_usd?: number;
  key_features: string[];
}

export default function DirectedEnergyPage() {
  const { data: systems, loading, error, apiError, isDemoData } = useApiData<DEWSystem[]>('/api/dew', []);

  return (
    <PageWrapper title="DIRECTED ENERGY WEAPONS // DEW REGISTRY" subtitle="HIGH-ENERGY LASERS // MICROWAVE INTERDICTION // SPEED-OF-LIGHT EFFECTS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">RESONATING_GAIN_MEDIUM...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">DEW_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(systems || []).map((s, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-hairline hover:border-accent-breeze/50 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-10">
                 <div className="w-16 h-1 bg-accent-breeze" />
              </div>

              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                    {s.name}
                  </h3>
                  <div className="text-[11px] text-body-mid font-mono uppercase">
                    {s.country} // {s.type}
                  </div>
                </div>
                <div className="text-right">
                   <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Status</div>
                   <div className="text-[11px] font-normal text-ink uppercase">{s.status}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-hairline">
                <div>
                  <h4 className="text-[11px] text-body-mid uppercase font-normal mb-1">Output Power</h4>
                  <div className="text-sm font-normal text-ink">{s.power_kw ? `${s.power_kw} KW` : 'CLASSIFIED'}</div>
                </div>
                <div>
                  <h4 className="text-[11px] text-body-mid uppercase font-normal mb-1">Cost Per Engagement</h4>
                  <div className="text-sm font-normal text-ink italic">
                    {s.cost_per_shot_usd ? `$${s.cost_per_shot_usd}` : 'N/A'}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                 <h4 className="text-[11px] text-body-mid uppercase font-normal mb-1">Primary Role</h4>
                 <div className="text-[11px] text-accent-breeze font-normal uppercase tracking-caption-mono-sm">{s.primary_role}</div>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">Key Features</h4>
                <div className="flex flex-wrap gap-2">
                  {s.key_features.map((feat, fi) => (
                    <span key={fi} className="px-2 py-0.5 bg-accent-breeze/5 border border-hairline/10 rounded-sm text-[11px] text-body-mid uppercase italic font-normal">
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-accent-breeze/5 border border-hairline p-6 rounded-sm flex gap-8 items-start relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-accent-breeze animate-pulse" />
            <div className="flex flex-col gap-2 shrink-0">
               <div className="text-4xl font-normal text-accent-breeze/20 italic font-mono tracking-tighter">ZERO_LATENCY</div>
               <div className="text-xl font-normal text-accent-breeze italic font-mono tracking-tighter">LIGHT SPEED</div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-2">The Magazine Problem Resolved</h4>
              <p className="text-[11px] text-accent-breeze/70 leading-relaxed italic">
                Directed Energy Weapons (DEW) provide a revolutionary solution to the &quot;magazine depth&quot; problem inherent in kinetic air-defense systems. While traditional interceptors cost millions and are finite in supply, DEW systems offer a near-infinite magazine as long as power is supplied, with an engagement cost measured in dollars rather than millions. As swarming UAV tactics become standard, DEW arrays represent the only cost-effective path to persistent area defense.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
