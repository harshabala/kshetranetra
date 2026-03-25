'use client';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';

interface SpaceSat {
  name: string;
  country: string;
  type: 'recon' | 'comms' | 'navigation' | 'early_warning' | 'elint' | 'asat_weapon';
  orbit: 'LEO' | 'MEO' | 'GEO' | 'HEO';
  altitude_km: number;
  status: 'operational' | 'degraded' | 'destroyed';
  description: string;
}

const TYPE_COLORS: Record<string, string> = { recon: '#00e5ff', comms: '#00ff41', navigation: '#ffbf00', early_warning: '#ff0040', elint: '#aa66ff', asat_weapon: '#ff6b9d' };
const ORBIT_Y: Record<string, number> = { LEO: 300, MEO: 200, GEO: 100, HEO: 50 };
const FLAG: Record<string, string> = { USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', IND: '🇮🇳' };

const SATS: SpaceSat[] = [
  { name: 'KH-11 (KENNEN)', country: 'USA', type: 'recon', orbit: 'LEO', altitude_km: 260, status: 'operational', description: 'NRO electro-optical reconnaissance satellite. Resolution <10cm.' },
  { name: 'NROL-82', country: 'USA', type: 'recon', orbit: 'LEO', altitude_km: 400, status: 'operational', description: 'Next-gen NRO imagery satellite launched 2024. FMV capability.' },
  { name: 'SBIRS GEO-6', country: 'USA', type: 'early_warning', orbit: 'GEO', altitude_km: 35786, status: 'operational', description: 'Missile launch detection via IR sensor. Part of OPIR constellation.' },
  { name: 'GPS III SV06', country: 'USA', type: 'navigation', orbit: 'MEO', altitude_km: 20200, status: 'operational', description: 'Military GPS with M-code anti-jamming. Sub-meter accuracy.' },
  { name: 'MUOS-5', country: 'USA', type: 'comms', orbit: 'GEO', altitude_km: 35786, status: 'operational', description: 'Mobile User Objective System. UHF SATCOM for tactical forces.' },
  { name: 'INTRUDER-14', country: 'USA', type: 'elint', orbit: 'LEO', altitude_km: 600, status: 'operational', description: 'NSA SIGINT satellite. Intercepts radar and communication signals.' },
  { name: 'Kosmos-2558', country: 'RUS', type: 'recon', orbit: 'LEO', altitude_km: 380, status: 'operational', description: 'Russian inspector satellite. Shadowed US spy satellite in 2022.' },
  { name: 'Liana EKS', country: 'RUS', type: 'early_warning', orbit: 'HEO', altitude_km: 38000, status: 'operational', description: 'Tundra orbit early warning satellite. Covers northern approaches.' },
  { name: 'GLONASS-K2', country: 'RUS', type: 'navigation', orbit: 'MEO', altitude_km: 19100, status: 'operational', description: 'Russian navigation satellite. Modernized GLONASS constellation.' },
  { name: 'Nudol DA-ASAT', country: 'RUS', type: 'asat_weapon', orbit: 'LEO', altitude_km: 500, status: 'operational', description: 'Direct-ascent ASAT weapon. Tested 2021 creating debris field.' },
  { name: 'Gaofen-14', country: 'CHN', type: 'recon', orbit: 'LEO', altitude_km: 500, status: 'operational', description: 'Chinese high-resolution optical satellite. <0.5m resolution.' },
  { name: 'BeiDou-3 M23', country: 'CHN', type: 'navigation', orbit: 'MEO', altitude_km: 21528, status: 'operational', description: 'Chinese navigation system. Global coverage achieved 2020.' },
  { name: 'SJ-21', country: 'CHN', type: 'elint', orbit: 'GEO', altitude_km: 35786, status: 'operational', description: 'Space debris cleanup satellite with robotic arm. Possible dual-use for satellite capture.' },
  { name: 'SC-19 ASAT', country: 'CHN', type: 'asat_weapon', orbit: 'LEO', altitude_km: 865, status: 'operational', description: 'Kinetic ASAT. Destroyed FY-1C in 2007 test. 3,000+ debris objects.' },
  { name: 'RISAT-2BR2', country: 'IND', type: 'recon', orbit: 'LEO', altitude_km: 557, status: 'operational', description: 'Indian SAR reconnaissance satellite. All-weather imaging.' },
  { name: 'GSAT-7A', country: 'IND', type: 'comms', orbit: 'GEO', altitude_km: 35786, status: 'operational', description: 'Indian Air Force dedicated military SATCOM.' },
  { name: 'NavIC IRNSS-1I', country: 'IND', type: 'navigation', orbit: 'GEO', altitude_km: 35786, status: 'operational', description: 'Indian regional navigation. Accuracy <5m over Indian subcontinent.' },
];

export default function SpaceAssetsPage() {
  const [selectedSat, setSelectedSat] = useState<SpaceSat | null>(null);

  return (
    <PageWrapper title="SPACE DOMAIN AWARENESS" subtitle="MILITARY SATELLITE CONSTELLATIONS & COUNTER-SPACE WEAPONS">
      <div className="max-w-7xl mx-auto space-y-8">

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'TRACKED ASSETS', value: SATS.length, color: '#00e5ff' },
          { label: 'ASAT WEAPONS', value: SATS.filter((s) => s.type === 'asat_weapon').length, color: '#ff0040' },
          { label: 'COUNTRIES', value: new Set(SATS.map((s) => s.country)).size, color: '#ffbf00' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#001122', border: '1px solid #00e5ff15', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Orbital diagram */}
      <div style={{ marginBottom: 24 }}>
        <svg width="100%" viewBox="0 0 800 370" style={{ display: 'block' }}>
          <rect width="800" height="370" fill="#000510" />
          {/* Orbit bands */}
          {Object.entries(ORBIT_Y).map(([orbit, y]) => (
            <g key={orbit}>
              <line x1="0" y1={y} x2="800" y2={y} stroke="#00e5ff11" strokeWidth={1} strokeDasharray="4,4" />
              <text x={4} y={y - 4} fill="#00e5ff33" fontSize="8" fontFamily="monospace">{orbit}</text>
            </g>
          ))}
          {/* Earth */}
          <rect x={0} y={340} width={800} height={30} fill="#001a33" />
          <text x={400} y={358} textAnchor="middle" fill="#00e5ff22" fontSize="9" fontFamily="monospace">EARTH SURFACE</text>
          {/* Satellites */}
          {SATS.map((sat, i) => {
            const y = ORBIT_Y[sat.orbit] || 200;
            const x = 30 + (i * 45) % 750;
            const color = TYPE_COLORS[sat.type];
            const isSelected = selectedSat?.name === sat.name;
            return (
              <g key={i} style={{ cursor: 'pointer' }} onClick={() => setSelectedSat(isSelected ? null : sat)}>
                <circle cx={x} cy={y} r={isSelected ? 7 : 4} fill={color + '66'} stroke={isSelected ? '#fff' : color} strokeWidth={1.5} />
                <text x={x} y={y - 8} textAnchor="middle" fill="#555" fontSize="6" fontFamily="monospace">{sat.name.length > 12 ? sat.name.slice(0, 12) + '..' : sat.name}</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
        {Object.entries(TYPE_COLORS).map(([t, c]) => (
          <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: c }} />
            <span style={{ color: '#888', fontSize: 9, textTransform: 'capitalize' }}>{t.replace('_', ' ')}</span>
          </div>
        ))}
      </div>

      {/* Detail */}
      {selectedSat && (
        <div style={{ background: '#001122', border: `1px solid ${TYPE_COLORS[selectedSat.type]}44`, borderRadius: 8, padding: 16, maxWidth: 600, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <span style={{ color: '#e0e0e0', fontSize: 16, fontWeight: 'bold' }}>{FLAG[selectedSat.country]} {selectedSat.name}</span>
            <button onClick={() => setSelectedSat(null)} style={{ background: 'transparent', border: 'none', color: '#555', fontSize: 16, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8, marginBottom: 10 }}>
            {[
              { l: 'TYPE', v: selectedSat.type.replace('_', ' '), c: TYPE_COLORS[selectedSat.type] },
              { l: 'ORBIT', v: selectedSat.orbit, c: '#00e5ff' },
              { l: 'ALTITUDE', v: `${selectedSat.altitude_km.toLocaleString()} km`, c: '#ffbf00' },
              { l: 'STATUS', v: selectedSat.status, c: '#00ff41' },
            ].map((s) => (
              <div key={s.l}><div style={{ color: '#555', fontSize: 9, letterSpacing: 1 }}>{s.l}</div><div style={{ color: s.c, fontSize: 11, marginTop: 2, textTransform: 'uppercase' }}>{s.v}</div></div>
            ))}
          </div>
          <div style={{ color: '#888', fontSize: 11, lineHeight: 1.6 }}>{selectedSat.description}</div>
        </div>
      )}
      </div>
    </PageWrapper>
  );
}
