'use client';

import React from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import NukeDeterrenceSim, { NuclearArsenal } from '@/components/NukeDeterrenceSim';
import LoadingFallback from '@/components/LoadingFallback';
import { useApiData } from '@/hooks/useApiData';

export default function NuclearPage() {
  const { data: arsenals, loading, error, refetch } = useApiData<NuclearArsenal[]>('/api/nuclear', []);

  const hasData = (arsenals || []).length > 0;

  return (
    <PageWrapper title="NUCLEAR DOMAIN" subtitle="STRATEGIC ASSET READINESS & DETERRENCE STABILITY">
      {/* Flagship HUD loading state (matches Live War Room polish) */}
      {loading && (
        <div className="mb-8">
          <LoadingFallback label="STRATEGIC EQUILIBRIUM & ARSENAL FEEDS" />
          <div className="text-center text-[11px] text-accent-sunset/60 font-mono tracking-[2px] mt-2">PULLING SIPRI + NATIONAL SEED • WORLD STATE SYNC</div>
        </div>
      )}

      {/* Flagship HUD error state with retry (credible intel product) */}
      {error && (
        <div className="mb-8 hud-panel p-6 border border-hostile/30 bg-hostile/5 max-w-3xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="hud-kicker text-hostile">DETERRENCE INTEL LINK FAULT</div>
              <div className="text-sm mt-1 text-ink/80 font-mono">{error}</div>
              <div className="text-[11px] text-body-mid mt-2">Fallback posture data may be shown. Real-time seed sync recommended.</div>
            </div>
            <button onClick={refetch} className="px-4 py-1.5 text-xs border border-hostile/40 hover:bg-hostile/10 rounded font-mono tracking-caption-mono-sm">RETRY FEED</button>
          </div>
        </div>
      )}

      {/* Empty state — professional, not demo-y */}
      {!loading && !hasData && !error && (
        <div className="hud-panel p-10 text-center border border-hairline max-w-xl mx-auto mb-8">
          <div className="hud-kicker text-accent-sunset">NO ACTIVE ARSENAL MONITORS</div>
          <p className="mt-3 text-ink/60">Nuclear seed intact. Backend /api/nuclear quiet or no matching records returned.</p>
          <button onClick={refetch} className="mt-4 text-xs px-4 py-2 border border-white/20 rounded hover:bg-canvas-soft font-mono">RESCAN STRATEGIC ASSETS</button>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <NukeDeterrenceSim arsenals={arsenals || []} />
          </div>
          <div className="space-y-6">
            <section className="hud-panel p-6 border border-hairline">
              <h4 className="hud-kicker text-body-mid mb-4">SECOND-STRIKE DEPTH</h4>
              <div className="space-y-4">
                {[
                  { region: 'Arctic Patrol', subs: 4, readiness: '100%' },
                  { region: 'Pacific Transit', subs: 6, readiness: '84%' },
                  { region: 'Atlantic Silent', subs: 3, readiness: '100%' }
                ].map((s, i) => (
                  <div key={i} className="flex justify-between items-center text-[11px] font-mono">
                    <span className="text-ink/60 uppercase">{s.region}</span>
                    <span className="text-ink font-normal">{s.readiness}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="hud-panel p-6 border border-accent-sunset/20 bg-canvas-soft">
              <h4 className="hud-kicker text-accent-sunset mb-3">WARNING DETECTION SYSTEM</h4>
              <div className="p-4 border border-accent-sunset/30 bg-canvas-soft/40 text-accent-sunset text-[11px] uppercase font-normal italic font-mono leading-snug">
                BMEWS Node 4 reporting anomalous ionospheric signatures. Satellite IR-SCAN confirms no thermal plumes. False alert probability: 0.992.
              </div>
            </section>

            {/* sdd-2: Premium integration with the new Live War Room hero (flagship quality) */}
            <section className="hud-panel p-6 border border-hairline">
              <div className="hud-kicker text-accent-sunset tracking-[2px] mb-1">LIVE SIMULATION FEED</div>
              <div className="text-lg font-normal text-ink tracking-tight mb-2">Inject These Postures into War Room</div>
              <p className="text-sm text-ink/70 mb-4">Current arsenals and triad data become the initial world_state for the full LLM simulation engine. Launch a real run with pre-filled nuclear context.</p>
              
              <Link 
                href="/war-room?prompt=Assess nuclear deterrence stability under current global arsenals. Model second-strike survivability, escalation risk, and MAD dynamics under elevated alert conditions using live seed triad and doctrine data." 
                className="block w-full text-center px-5 py-3 rounded-sm border-2 border-ink hover:bg-primary hover:text-black text-accent-sunset text-sm font-normal tracking-[1.5px] transition"
              >
                LAUNCH LIVE WAR ROOM — CURRENT GLOBAL POSTURE
              </Link>
              <div className="text-center text-[11px] text-body-mid mt-2 font-mono tracking-caption-mono-sm">PREFILLS PROMPT • REAL ENRICHMENT + TACTICAL MAP</div>
            </section>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
