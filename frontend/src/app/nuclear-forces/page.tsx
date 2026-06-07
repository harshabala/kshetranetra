'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useMemo } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import NuclearForces from '@/components/NuclearForces';
import LoadingFallback from '@/components/LoadingFallback';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_ARSENALS = [
  { country: 'USA', total_warheads: 5244, deployed: 1770, reserve: 1938, retired_awaiting_dismantlement: 1536, delivery_systems: { icbm: 400, slbm: 280, bomber: 60 }, first_test_year: 1945, policy: 'Calculated Ambiguity', npt_status: 'NWS (P5)' },
  { country: 'RUS', total_warheads: 5889, deployed: 1674, reserve: 2815, retired_awaiting_dismantlement: 1400, delivery_systems: { icbm: 310, slbm: 160, bomber: 67 }, first_test_year: 1949, policy: 'Escalate to De-escalate', npt_status: 'NWS (P5)' },
  { country: 'CHN', total_warheads: 500, deployed: 24, reserve: 476, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 234, slbm: 72, bomber: 20 }, first_test_year: 1964, policy: 'No First Use', npt_status: 'NWS (P5)' },
  { country: 'FRA', total_warheads: 290, deployed: 280, reserve: 10, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 0, slbm: 48, bomber: 40 }, first_test_year: 1960, policy: 'Calculated Ambiguity', npt_status: 'NWS (P5)' },
  { country: 'GBR', total_warheads: 225, deployed: 120, reserve: 105, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 0, slbm: 48, bomber: 0 }, first_test_year: 1952, policy: 'Calculated Ambiguity', npt_status: 'NWS (P5)' },
  { country: 'IND', total_warheads: 172, deployed: 0, reserve: 172, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 12, slbm: 12, bomber: 48 }, first_test_year: 1974, policy: 'No First Use', npt_status: 'Non-signatory' },
  { country: 'PAK', total_warheads: 170, deployed: 0, reserve: 170, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 0, slbm: 8, bomber: 36 }, first_test_year: 1998, policy: 'First Use (tactical)', npt_status: 'Non-signatory' },
  { country: 'ISR', total_warheads: 90, deployed: 0, reserve: 90, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 25, slbm: 6, bomber: 8 }, first_test_year: 0, policy: 'Nuclear Ambiguity', npt_status: 'Non-signatory' },
  { country: 'PRK', total_warheads: 50, deployed: 0, reserve: 50, retired_awaiting_dismantlement: 0, delivery_systems: { icbm: 6, slbm: 2, bomber: 0 }, first_test_year: 2006, policy: 'Preemptive Use', npt_status: 'Withdrew 2003' },
];

export default function NuclearForcesPage() {
  const { data: arsenals, loading, error, refetch } = useApiData('/api/nuclear', FALLBACK_ARSENALS);
  const ARSENALS = arsenals || FALLBACK_ARSENALS;
  const totalWarheads = useMemo(() => ARSENALS.reduce((s, a) => s + a.total_warheads, 0), [ARSENALS]);
  const totalDeployed = useMemo(() => ARSENALS.reduce((s, a) => s + a.deployed, 0), [ARSENALS]);
  const noFirstUseCount = useMemo(() => ARSENALS.filter((a) => a.policy === 'No First Use').length, [ARSENALS]);

  const hasData = ARSENALS.length > 0;

  return (
    <PageWrapper 
      title="NUCLEAR FORCES STATUS" 
      subtitle="STRATEGIC FORCES COMMAND • SIPRI + NATIONAL DECLARATIONS • LIVE SEED"
      stats={[
        { label: 'NUCLEAR STATES', value: ARSENALS.length, color: HUD.amber },
        { label: 'TOTAL WARHEADS', value: totalWarheads.toLocaleString(), color: HUD.red },
        { label: 'DEPLOYED', value: totalDeployed.toLocaleString(), color: '#ff8800' },
        { label: 'NO FIRST USE', value: noFirstUseCount, color: HUD.green },
      ]}
    >
      {/* Elevated HUD loading / error / empty states */}
      {loading && <LoadingFallback label="GLOBAL ARSENAL MATRIX" />}
      {error && (
        <div className="hud-panel p-5 border border-hostile/30 mb-6 flex items-center justify-between">
          <div className="text-sm text-hostile">FORCES FEED FAULT: {error}. Using authoritative fallback seed.</div>
          <button onClick={refetch} className="text-xs px-3 py-1 border border-hostile/40 rounded tracking-caption-mono-sm hover:bg-hostile/10">REFETCH</button>
        </div>
      )}
      {!loading && !hasData && (
        <div className="hud-panel p-8 text-center text-ink/60 mb-6">No force data. Seed healthy — check backend nuclear router.</div>
      )}

      <div className="max-w-7xl mx-auto space-y-6 pb-12">
        <NuclearForces arsenals={ARSENALS} />

        {/* sdd-2: Premium flagship integration with the Live War Room hero flow */}
        <div className="hud-panel p-7 border border-hairline mt-10">
          <div className="hud-kicker text-accent-sunset tracking-[2px] mb-1">LIVE SIMULATION FEED — NUCLEAR POSTURE</div>
          <div className="text-xl font-normal tracking-tight text-ink mb-3">Feed Current Arsenals into the War Room</div>
          <p className="text-sm text-ink/70 max-w-3xl mb-5">
            These authoritative SIPRI + national declaration numbers (triad counts, doctrine, modernization) are directly injected as the starting world_state for the LLM simulation engine.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Link 
              href="/war-room?prompt=Global nuclear forces status: model deterrence stability and second-strike outcomes between the two largest arsenals under current deployed numbers, policies, and alert conditions using live seed data." 
              className="hud-panel p-4 border border-white/25 hover:border-ink text-sm transition"
            >
              <div className="text-accent-sunset text-xs tracking-caption-mono-sm mb-1">PRE-FILLED • P2P STABILITY</div>
              <div className="font-normal">Current Global Posture — Live Run</div>
            </Link>
            <Link 
              href="/war-room?prompt=What-if: One major nuclear power surges tactical deployed systems 35%. Assess adversary response, escalation ladders, and second-strike survivability with current triad data from seed." 
              className="hud-panel p-4 border border-hairline hover:border-white/30 text-sm transition"
            >
              <div className="text-xs text-body-mid tracking-caption-mono-sm mb-1">PRE-FILLED • WHAT-IF SURGE</div>
              <div className="font-normal">Tactical Deployment Surge Scenario</div>
            </Link>
          </div>

          <div className="mt-3 text-right">
            <Link href="/nuclear-c2" className="text-xs text-body-mid hover:text-ink tracking-caption-mono-sm">CORRELATE WITH NC2 COMMAND HIERARCHY →</Link>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
