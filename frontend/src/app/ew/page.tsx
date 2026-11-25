'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface EWSystem {
  id: string;
  name: string;
  country: string;
  type: string;
  frequency_range: string;
  effective_range_km: number;
  platforms: string[];
  capabilities: string[];
}

export default function EWPage() {
  const { data: systems, loading, error, apiError, isDemoData } = useApiData<EWSystem[]>('/api/ew', []);

  return (
    <PageWrapper title="ELECTRONIC WARFARE (EW) & SIGINT" subtitle="SPECTRUM DOMINANCE // SIGNAL INTERDICTION // JAMMING OVERLAYS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-accent-breeze animate-pulse font-mono py-2 uppercase text-[11px]">SCANNING_ELECTROMAGNETIC_SPECTRUM...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">SPECTRUM_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(systems || []).map((s) => (
            <div key={s.id} className="hud-panel p-6 space-y-4 border border-hairline/10 hover:border-accent-breeze/40 transition-all group bg-canvas">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-normal text-ink italic tracking-tighter uppercase group-hover:text-accent-breeze transition-colors">
                      {s.name}
                    </h3>
                    <div className="text-[11px] text-body-mid font-mono uppercase tracking-caption-mono-sm">{s.country} // {s.type}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-body-mid uppercase font-normal mb-1">Max Range</div>
                    <div className="text-sm font-normal text-accent-breeze italic">{s.effective_range_km} KM</div>
                  </div>
               </div>

               <div className="space-y-1">
                  <div className="text-[11px] text-ink/20 uppercase font-normal">Frequency Spectrum</div>
                  <div className="text-[11px] font-mono text-accent-breeze/80 tracking-caption-mono-sm">{s.frequency_range}</div>
               </div>

               <div className="pt-4 border-t border-hairline">
                  <div className="text-[11px] text-ink/20 uppercase font-normal mb-2">Operational Capabilities</div>
                  <div className="flex flex-wrap gap-2">
                     {s.capabilities.map((cap, ci) => (
                       <span key={ci} className="px-1.5 py-0.5 bg-accent-breeze/5 border border-hairline/10 text-[11px] text-accent-breeze/60 uppercase font-mono">
                         {cap}
                       </span>
                     ))}
                  </div>
               </div>

               <div className="pt-2">
                  <div className="text-[11px] text-ink/20 uppercase font-normal mb-1">Primary Platforms</div>
                  <div className="text-[11px] text-body-mid font-mono italic">
                    {s.platforms.join(' // ')}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-accent-breeze/5 border border-hairline p-6 rounded flex gap-6 items-center">
            <div className="w-12 h-12 border border-hairline flex items-center justify-center shrink-0">
               <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="w-1 bg-accent-breeze/60 animate-bounce motion-reduce:animate-none" style={{ height: `${20 + Math.random() * 20}px`, animationDelay: `${i * 0.1}s` }} />
                  ))}
               </div>
            </div>
            <div>
              <h4 className="text-[11px] font-normal text-accent-breeze uppercase tracking-caption-mono-sm mb-1">Spectrum Contestation</h4>
              <p className="text-[11px] text-body-mid leading-relaxed italic">
                Modern conflict is won or lost in the first nanoseconds of the electromagnetic opening phase. Jamming aircraft (e.g., EA-18G Growler) and ground-based EW complexes (e.g., Krasukha-4) aim to blind enemy radar, sever command links, and lure incoming precision munitions away from high-value targets. Cognitive EW leveraging machine learning is the next frontier for real-time waveform adaptation.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
