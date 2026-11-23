'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface Theater {
  id: string;
  name: string;
  region: string;
  strategic_importance: number;
  key_features: string[];
  installations: string[];
  conflicts: string[];
}

export default function TheatersPage() {
  const { data: theatersData, loading, error, apiError, isDemoData } = useApiData<Theater[]>('/api/theaters', []);

  return (
    <PageWrapper title="THEATERS OF OPERATIONS" subtitle="STRATEGIC ZONES // KEY GEOGRAPHIC FEATURES & CRITICAL INSTALLATIONS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-xs px-1">CALCULATING_THEATER_DENSITY...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs px-1">SATELLITE_LINK_OFFLINE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(theatersData || []).map((theater) => (
            <div key={theater.id} className="bg-canvas-card border border-hairline rounded-sm p-6 group hover:border-hairline transition-all">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-normal text-ink italic tracking-tighter uppercase font-mono">{theater.name}</h2>
                  <div className="text-[11px] text-body-mid mt-1 font-mono uppercase tracking-caption-mono-sm">{theater.region}</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-body-mid mb-1 font-mono font-normal tracking-caption-mono-sm uppercase">STRATEGIC_IMPORTANCE</div>
                  <div className="flex gap-1">
                    {[...Array(10)].map((_, i) => (
                      <div 
                        key={i} 
                        className={`w-1.5 h-3 rounded-full ${i < theater.strategic_importance ? 'bg-hostile' : 'bg-white/5'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-8">
                <div>
                  <h3 className="text-[11px] text-ink/60 font-normal mb-3 tracking-caption-mono-sm uppercase font-mono border-b border-accent-breeze/10 pb-1">GEOSPATIAL_FEATURES</h3>
                  <ul className="list-none space-y-2">
                    {theater.key_features.map((feature, i) => (
                      <li key={i} className="text-[11px] text-body font-mono flex items-center gap-2">
                        <span className="w-1 h-1 bg-accent-breeze/40 rounded-full" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-[11px] text-accent-twilight/60 font-normal mb-3 tracking-caption-mono-sm uppercase font-mono border-b border-accent-twilight/10 pb-1">PRIMARY_INSTALLATIONS</h3>
                  <ul className="list-none space-y-2">
                    {theater.installations.map((inst, i) => (
                      <li key={i} className="text-[11px] text-body font-mono flex items-center gap-2">
                        <span className="w-1 h-1 bg-accent-twilight/40 rounded-full" />
                        {inst}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-hairline">
                <h3 className="text-[11px] text-hostile/60 font-normal mb-3 tracking-caption-mono-sm uppercase font-mono">ONGOING_OPERATIONAL_FLASHPOINTS</h3>
                <div className="flex flex-wrap gap-2">
                  {theater.conflicts.map((conflict, i) => (
                    <span key={i} className="px-2 py-1 bg-canvas-soft border border-red-900/40 text-hostile text-[11px] rounded uppercase font-normal tracking-tight font-mono">
                      {conflict}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
