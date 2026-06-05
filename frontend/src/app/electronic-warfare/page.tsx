'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface EWSystem {
  system_name: string;
  country: string;
  type: string;
  role: string;
  target_domain: string[];
  max_range_km: number;
  platform: string;
  status: string;
  description: string;
}

export default function ElectronicWarfarePage() {
  const { data: systems, loading, error, apiError, isDemoData } = useApiData<EWSystem[]>('/api/ew', []);

  return (
    <PageWrapper title="ELECTRONIC WARFARE SYSTEMS" subtitle="SPECTRUM DOMINANCE // SIGNAL INTERDICTION // NON-KINETIC EFFECTS" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        {loading && <div className="text-[#ffbf00] animate-pulse font-mono py-2 uppercase text-[10px]">ANALYZING_SPECTRUM_INTERFERENCE...</div>}
        {error && <div className="text-red-500 font-mono py-2 uppercase text-[10px]">EW_LINK_FAILURE: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(systems || []).map((s, i) => (
            <div key={i} className="hud-panel p-6 space-y-4 border border-[#ffbf00]/20 hover:border-[#ffbf00]/50 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 p-2 opacity-5 italic text-[10px] font-black uppercase tracking-[0.5em] pointer-events-none select-none">
                {s.system_name} // {s.country}
              </div>

              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-black text-white italic tracking-tighter uppercase group-hover:text-[#ffbf00] transition-colors">
                    {s.system_name}
                  </h3>
                  <div className="text-[10px] text-white/40 font-mono uppercase">
                    {s.country} // {s.type}
                  </div>
                </div>
                <span className="px-2 py-0.5 border border-[#ffbf00]/30 text-[9px] font-black text-[#ffbf00] uppercase tracking-widest">
                  {s.role}
                </span>
              </div>

              <p className="text-[10px] text-white/60 leading-relaxed italic">
                {s.description}
              </p>

              <div className="grid grid-cols-2 gap-4 py-4 border-y border-white/5">
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-black mb-1">Effective Range</div>
                  <div className="text-sm font-black text-white">{s.max_range_km} KM</div>
                </div>
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-black mb-1">Deployment Platform</div>
                  <div className="text-xs font-black text-white font-mono uppercase">{s.platform}</div>
                </div>
                <div>
                  <div className="text-[8px] text-white/30 uppercase font-black mb-1">Status</div>
                  <div className="text-sm font-black text-[#00ff41]">{s.status}</div>
                </div>
                <div className="flex flex-col justify-center">
                   <div className="text-[8px] text-white/30 uppercase font-black mb-1">Spectrum Integrity</div>
                   <div className="h-1 bg-white/5 w-full rounded-full overflow-hidden">
                      <div className="h-full bg-[#ffbf00] w-[85%] animate-pulse" />
                   </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[9px] text-white/40 uppercase font-black tracking-widest">Target Domains</div>
                <div className="flex flex-wrap gap-2">
                  {s.target_domain.map((domain, di) => (
                    <span key={di} className="px-2 py-0.5 bg-[#ffbf00]/5 border border-[#ffbf00]/10 rounded-sm text-[8px] text-[#ffbf00]/80 uppercase">
                      {domain}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-[#ffbf00]/5 border border-[#ffbf00]/20 p-6 rounded-lg">
          <h4 className="text-[10px] font-black text-[#ffbf00] uppercase tracking-[0.2em] mb-3">Spectrum Sovereignty Assessment</h4>
          <p className="text-[10px] text-[#ffbf00]/70 leading-relaxed italic">
            Electronic Warfare (EW) remains the most critical enabler for multi-domain operations. The ability to deny or degrade the enemy&apos;s use of the electromagnetic spectrum while protecting allied C2 links is often the singular determinant of mission success in high-intensity peer conflict.
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
