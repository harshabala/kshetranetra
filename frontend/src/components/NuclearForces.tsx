'use client';

import React, { useState, useMemo } from 'react';

interface NuclearArsenal {
  country: string;
  total_warheads: number;
  deployed: number;
  reserve: number;
  retired_awaiting_dismantlement: number;
  delivery_systems: { icbm: number; slbm: number; bomber: number };
  first_test_year: number;
  policy: string;
  npt_status: string;
}

interface NuclearForcesProps { arsenals: NuclearArsenal[]; }

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', FRA: '🇫🇷', GBR: '🇬🇧', IND: '🇮🇳', PAK: '🇵🇰', ISR: '🇮🇱', PRK: '🇰🇵',
};

export default function NuclearForces({ arsenals }: NuclearForcesProps) {
  const [selectedCountry, setSelectedCountry] = useState<NuclearArsenal | null>(null);
  const totalWarheads = useMemo(() => arsenals.reduce((s, a) => s + a.total_warheads, 0), [arsenals]);
  const sorted = useMemo(() => [...arsenals].sort((a, b) => b.total_warheads - a.total_warheads), [arsenals]);
  const maxWarheads = sorted[0]?.total_warheads || 1;

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #ffbf0033', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <span style={{ color: '#ffbf00', fontSize: 11, letterSpacing: 2 }}>TOTAL GLOBAL NUCLEAR WARHEADS</span>
        <div style={{ color: '#ff0040', fontSize: 36, fontWeight: 'bold', marginTop: 4 }}>☢ {totalWarheads.toLocaleString()}</div>
      </div>

      {/* Bar chart */}
      <div style={{ marginBottom: 24 }}>
        {sorted.map((a) => {
          const barPct = (a.total_warheads / maxWarheads) * 100;
          const deployedPct = (a.deployed / maxWarheads) * 100;
          const isSelected = selectedCountry?.country === a.country;
          return (
            <div key={a.country} onClick={() => setSelectedCountry(isSelected ? null : a)} style={{ display: 'flex', alignItems: 'center', marginBottom: 8, cursor: 'pointer' }}>
              <div style={{ width: 50, textAlign: 'right', paddingRight: 8, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                <span style={{ fontSize: 14 }}>{FLAG_EMOJIS[a.country]}</span>
                <span style={{ color: '#888', fontSize: 10 }}>{a.country}</span>
              </div>
              <div style={{ flex: 1, position: 'relative', height: 20 }}>
                <div style={{ width: `${barPct}%`, height: '100%', background: '#ff004033', borderRadius: 3, transition: 'width 0.5s' }} />
                <div style={{ position: 'absolute', top: 0, left: 0, width: `${deployedPct}%`, height: '100%', background: '#ff004088', borderRadius: 3 }} />
                <span style={{ position: 'absolute', right: 4, top: 2, color: '#ff8800', fontSize: 10, fontWeight: 'bold' }}>
                  {a.total_warheads.toLocaleString()}
                </span>
              </div>
            </div>
          );
        })}
        <div style={{ display: 'flex', gap: 16, marginTop: 8, marginLeft: 50 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 12, height: 8, background: '#ff004088', borderRadius: 2 }} /><span style={{ color: '#888', fontSize: 9 }}>Deployed</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><div style={{ width: 12, height: 8, background: '#ff004033', borderRadius: 2 }} /><span style={{ color: '#888', fontSize: 9 }}>Total (incl. reserve)</span></div>
        </div>
      </div>

      {/* Triad breakdown */}
      <div style={{ color: '#ffbf00', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>NUCLEAR TRIAD DELIVERY SYSTEMS</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8, marginBottom: 20 }}>
        {sorted.filter((a) => a.delivery_systems.icbm + a.delivery_systems.slbm + a.delivery_systems.bomber > 0).map((a) => {
          const total = a.delivery_systems.icbm + a.delivery_systems.slbm + a.delivery_systems.bomber;
          const icbmPct = (a.delivery_systems.icbm / total) * 100;
          const slbmPct = (a.delivery_systems.slbm / total) * 100;
          return (
            <div key={a.country} style={{ background: '#111', borderRadius: 6, padding: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <span>{FLAG_EMOJIS[a.country]}</span>
                <span style={{ color: '#888', fontSize: 10 }}>{a.country}</span>
              </div>
              <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 4 }}>
                <div style={{ width: `${icbmPct}%`, background: '#ff0040' }} />
                <div style={{ width: `${slbmPct}%`, background: '#0088ff' }} />
                <div style={{ flex: 1, background: '#ffbf00' }} />
              </div>
              <div style={{ display: 'flex', gap: 8, fontSize: 9, color: '#888' }}>
                <span>ICBM: {a.delivery_systems.icbm}</span>
                <span>SLBM: {a.delivery_systems.slbm}</span>
                <span>Bomber: {a.delivery_systems.bomber}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail */}
      {selectedCountry && (
        <div style={{ background: '#111', border: '1px solid #ffbf0033', borderRadius: 8, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: '#e0e0e0', fontSize: 18 }}>{FLAG_EMOJIS[selectedCountry.country]} {selectedCountry.country}</span>
            <button onClick={() => setSelectedCountry(null)} style={{ background: 'transparent', border: 'none', color: '#555', fontSize: 16, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {[
              { l: 'TOTAL', v: selectedCountry.total_warheads.toLocaleString(), c: '#ff0040' },
              { l: 'DEPLOYED', v: selectedCountry.deployed.toLocaleString(), c: '#ff8800' },
              { l: 'RESERVE', v: selectedCountry.reserve.toLocaleString(), c: '#ffbf00' },
              { l: 'FIRST TEST', v: String(selectedCountry.first_test_year), c: '#00e5ff' },
              { l: 'POLICY', v: selectedCountry.policy, c: '#00ff41' },
              { l: 'NPT STATUS', v: selectedCountry.npt_status, c: '#aa66ff' },
            ].map((s) => (
              <div key={s.l}><div style={{ color: '#555', fontSize: 9, letterSpacing: 1 }}>{s.l}</div><div style={{ color: s.c, fontSize: 12, marginTop: 2 }}>{s.v}</div></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
