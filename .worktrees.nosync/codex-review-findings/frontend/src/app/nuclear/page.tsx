'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import NukeDeterrenceSim, { NuclearArsenal } from '@/components/NukeDeterrenceSim';
import { useApiData } from '@/hooks/useApiData';

export default function NuclearPage() {
  const { data: arsenals, loading, error } = useApiData<NuclearArsenal[]>('/api/nuclear', []);

  return (
    <PageWrapper title="NUCLEAR DOMAIN" subtitle="STRATEGIC ASSET READINESS & DETERRENCE STABILITY">
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4 px-4 uppercase text-xs">MONITORING_STRATEGIC_EQUILIBRIUM...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase text-xs">DETERRENCE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <NukeDeterrenceSim arsenals={arsenals || []} />
          </div>
          <div className="space-y-6">
            <section className="p-6 border border-white/10 bg-[#111]">
              <h4 className="text-[10px] font-black text-white/40 mb-4 uppercase tracking-widest leading-none">Second-Strike Depth</h4>
              <div className="space-y-4">
                {[
                  { region: 'Arctic Patrol', subs: 4, readiness: '100%' },
                  { region: 'Pacific Transit', subs: 6, readiness: '84%' },
                  { region: 'Atlantic Silent', subs: 3, readiness: '100%' }
                ].map((s, i) => (
                  <div key={i} className="flex justify-between items-center text-[10px] font-mono">
                    <span className="text-white/60 uppercase">{s.region}</span>
                    <span className="text-[#00ff41] font-black">{s.readiness}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="p-6 border border-white/10 bg-[#111]">
              <h4 className="text-[10px] font-black text-white/40 mb-4 uppercase tracking-widest leading-none">Warning Detection System</h4>
              <div className="p-4 border border-[#ffbf00]/30 bg-[#ffbf00]/5 text-[#ffbf00] text-[9px] uppercase font-black italic font-mono">
                BMEWS Node 4 reporting anomalous ionospheric signatures. Satellite IR-SCAN confirms no thermal plumes. False alert probability: 0.992.
              </div>
            </section>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
