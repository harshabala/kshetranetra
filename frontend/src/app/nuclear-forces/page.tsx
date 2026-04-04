'use client';

import React, { useMemo } from 'react';
import NuclearForces from '@/components/NuclearForces';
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
  const { data: arsenals, loading, error } = useApiData('/api/nuclear', FALLBACK_ARSENALS);
  const ARSENALS = arsenals || FALLBACK_ARSENALS;
  const totalWarheads = useMemo(() => ARSENALS.reduce((s, a) => s + a.total_warheads, 0), [ARSENALS]);
  const totalDeployed = useMemo(() => ARSENALS.reduce((s, a) => s + a.deployed, 0), [ARSENALS]);

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#ffbf00', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        ☢ NUCLEAR FORCES STATUS
      </h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 32 }}>Global nuclear arsenals, delivery systems, and policy postures</p>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 32 }}>
        {[
          { label: 'NUCLEAR STATES', value: ARSENALS.length, color: '#ffbf00' },
          { label: 'TOTAL WARHEADS', value: totalWarheads.toLocaleString(), color: '#ff0040' },
          { label: 'DEPLOYED', value: totalDeployed.toLocaleString(), color: '#ff8800' },
          { label: 'NO FIRST USE', value: ARSENALS.filter((a) => a.policy === 'No First Use').length, color: '#00ff41' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#111', border: '1px solid #ffbf0015', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <NuclearForces arsenals={ARSENALS} />
    </div>
  );
}
