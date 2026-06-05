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
        {loading && <div className="text-cyan-400 animate-pulse font-mono py-2 uppercase text-[10px]">SCANNING_ELECTROMAGNETIC_SPECTRUM...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">SPECTRUM_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(systems || []).map((s) => (
            <div key={s.id} className="hud-panel p-6 space-y-4 border border-cyan-500/10 hover:border-cyan-500/40 transition-all group bg-[#080a0a]">
               <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-cyan-400 transition-colors">
                      {s.name}
                    </h3>
                    <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest">{s.country} // {s.type}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[8px] text-white/30 uppercase font-black mb-1">Max Range</div>
                    <div className="text-sm font-black text-cyan-500 italic">{s.effective_range_km} KM</div>
                  </div>
               </div>

               <div className="space-y-1">
                  <div className="text-[8px] text-white/20 uppercase font-black">Frequency Spectrum</div>
                  <div className="text-[10px] font-mono text-cyan-400/80 tracking-widest">{s.frequency_range}</div>
               </div>

               <div className="pt-4 border-t border-white/5">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-2">Operational Capabilities</div>
                  <div className="flex flex-wrap gap-2">
                     {s.capabilities.map((cap, ci) => (
                       <span key={ci} className="px-1.5 py-0.5 bg-cyan-500/5 border border-cyan-500/10 text-[8px] text-cyan-400/60 uppercase font-mono">
                         {cap}
                       </span>
                     ))}
                  </div>
               </div>

               <div className="pt-2">
                  <div className="text-[8px] text-white/20 uppercase font-black mb-1">Primary Platforms</div>
                  <div className="text-[10px] text-white/50 font-mono italic">
                    {s.platforms.join(' // ')}
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="bg-cyan-500/5 border border-cyan-500/20 p-6 rounded flex gap-6 items-center">
            <div className="w-12 h-12 border border-cyan-500/20 flex items-center justify-center shrink-0">
               <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map(i => (
                    <div key={i} className="w-1 bg-cyan-500/60 animate-bounce" style={{ height: `${20 + Math.random() * 20}px`, animationDelay: `${i * 0.1}s` }} />
                  ))}
               </div>
            </div>
            <div>
              <h4 className="text-[10px] font-black text-cyan-400 uppercase tracking-[0.2em] mb-1">Spectrum Contestation</h4>
              <p className="text-[10px] text-white/40 leading-relaxed italic">
                Modern conflict is won or lost in the first nanoseconds of the electromagnetic opening phase. Jamming aircraft (e.g., EA-18G Growler) and ground-based EW complexes (e.g., Krasukha-4) aim to blind enemy radar, sever command links, and lure incoming precision munitions away from high-value targets. Cognitive EW leveraging machine learning is the next frontier for real-time waveform adaptation.
              </p>
            </div>
        </div>
      </div>
    </PageWrapper>
  );
}
