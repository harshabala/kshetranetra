'use client';

import React, { useState, useMemo } from 'react';
import { FilterSelect, PanelCloseButton } from '@/components/ui';

interface Missile {
  name: string;
  country: string;
  type: 'ICBM' | 'IRBM' | 'MRBM' | 'SRBM' | 'SLBM' | 'cruise' | 'hypersonic';
  range_km: number;
  payload_kg: number;
  guidance: string;
  speed: string;
  nuclear_capable: boolean;
  status: 'deployed' | 'testing' | 'development';
  description: string;
}

interface MissileTrackerProps {
  missiles: Missile[];
}

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', IND: '🇮🇳', PAK: '🇵🇰', IRN: '🇮🇷', PRK: '🇰🇵', ISR: '🇮🇱',
};

const TYPE_COLORS: Record<string, string> = {
  ICBM: '#ff0040', IRBM: '#ff7a17', MRBM: '#ffbf00', SRBM: '#00ff41',
  SLBM: '#00e5ff', cruise: '#aa66ff', hypersonic: '#ff6b9d',
};

const STATUS_COLORS: Record<string, string> = {
  deployed: '#00ff41', testing: '#ffbf00', development: '#00e5ff',
};

export default function MissileTracker({ missiles }: MissileTrackerProps) {
  const [filterCountry, setFilterCountry] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterNuclear, setFilterNuclear] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedMissile, setSelectedMissile] = useState<Missile | null>(null);

  const countries = useMemo(() => Array.from(new Set(missiles.map((m) => m.country))).sort(), [missiles]);
  const types = useMemo(() => Array.from(new Set(missiles.map((m) => m.type))).sort(), [missiles]);

  const filtered = useMemo(() => {
    let result = [...missiles];
    if (filterCountry) result = result.filter((m) => m.country === filterCountry);
    if (filterType) result = result.filter((m) => m.type === filterType);
    if (filterNuclear === 'yes') result = result.filter((m) => m.nuclear_capable);
    if (filterNuclear === 'no') result = result.filter((m) => !m.nuclear_capable);
    if (filterStatus) result = result.filter((m) => m.status === filterStatus);
    return result.sort((a, b) => b.range_km - a.range_km);
  }, [missiles, filterCountry, filterType, filterNuclear, filterStatus]);

  const maxRange = useMemo(() => Math.max(...missiles.map((m) => m.range_km)), [missiles]);

  const grouped = useMemo(() => {
    const groups: Record<string, Missile[]> = {};
    filtered.forEach((m) => {
      if (!groups[m.country]) groups[m.country] = [];
      groups[m.country].push(m);
    });
    return groups;
  }, [filtered]);

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <FilterSelect label="Filter missiles by country" value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{FLAG_EMOJIS[c] || ''} {c}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter missiles by type" value={filterType} onChange={(e) => setFilterType(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Types</option>
          {types.map((t) => <option key={t} value={t}>{t}</option>)}
        </FilterSelect>
        <FilterSelect label="Filter missiles by nuclear capability" value={filterNuclear} onChange={(e) => setFilterNuclear(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">Nuclear: All</option>
          <option value="yes">Nuclear Capable</option>
          <option value="no">Non-Nuclear</option>
        </FilterSelect>
        <FilterSelect label="Filter missiles by status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Status</option>
          <option value="deployed">Deployed</option>
          <option value="testing">Testing</option>
          <option value="development">Development</option>
        </FilterSelect>
      </div>

      {/* Range chart */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ color: '#00ff41', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>RANGE COMPARISON (KM)</div>
        <svg width="100%" viewBox={`0 0 800 ${filtered.length * 26 + 10}`} style={{ display: 'block' }}>
          {filtered.map((m, i) => {
            const barWidth = (m.range_km / maxRange) * 600;
            const color = TYPE_COLORS[m.type] || '#7d8187';
            return (
              <g key={`${m.name}-${i}`}
                style={{ cursor: 'pointer' }}
                onClick={() => setSelectedMissile(m)}
              >
                <text x={0} y={i * 26 + 15} fill="#7d8187" fontSize="11" fontFamily="monospace">{m.name}</text>
                <rect x={180} y={i * 26 + 4} width={barWidth} height={16} rx={3} fill={color} opacity={0.7} />
                {m.nuclear_capable && (
                  <text x={180 + barWidth + 4} y={i * 26 + 16} fill="#ffbf00" fontSize="11">☢</text>
                )}
                <text x={180 + barWidth + (m.nuclear_capable ? 20 : 4)} y={i * 26 + 15} fill="#7d8187" fontSize="11" fontFamily="monospace">
                  {m.range_km.toLocaleString()} km
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Detail card */}
      {selectedMissile && (
        <div style={{
          background: '#191919', border: `1px solid ${TYPE_COLORS[selectedMissile.type] || '#7d8187'}55`,
          borderRadius: 8, padding: 20, marginBottom: 20,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 24 }}>{FLAG_EMOJIS[selectedMissile.country] || ''}</span>
              <span style={{ color: '#dadbdf', fontSize: 18, fontWeight: 'bold' }}>{selectedMissile.name}</span>
              {selectedMissile.nuclear_capable && <span style={{ color: '#ffbf00', fontSize: 16 }}>☢</span>}
            </div>
            <PanelCloseButton onClick={() => setSelectedMissile(null)} label="Close missile detail" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 12 }}>
            {[
              { label: 'TYPE', value: selectedMissile.type, color: TYPE_COLORS[selectedMissile.type] },
              { label: 'RANGE', value: `${selectedMissile.range_km.toLocaleString()} km`, color: '#00ff41' },
              { label: 'PAYLOAD', value: `${selectedMissile.payload_kg.toLocaleString()} kg`, color: '#ffbf00' },
              { label: 'SPEED', value: selectedMissile.speed, color: '#00e5ff' },
              { label: 'GUIDANCE', value: selectedMissile.guidance, color: '#aa66ff' },
              { label: 'STATUS', value: selectedMissile.status.toUpperCase(), color: STATUS_COLORS[selectedMissile.status] },
            ].map((s) => (
              <div key={s.label}>
                <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>{s.label}</div>
                <div style={{ color: s.color, fontSize: 13, marginTop: 2 }}>{s.value}</div>
              </div>
            ))}
          </div>
          <div style={{ color: '#7d8187', fontSize: 12, lineHeight: 1.6 }}>{selectedMissile.description}</div>
        </div>
      )}

      {/* Grouped list */}
      {Object.entries(grouped).map(([country, missileList]) => (
        <div key={country} style={{ marginBottom: 16 }}>
          <div style={{ color: '#00ff41', fontSize: 12, letterSpacing: 2, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16 }}>{FLAG_EMOJIS[country] || ''}</span>
            {country} ({missileList.length})
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {missileList.map((m, i) => (
              <button key={i} onClick={() => setSelectedMissile(m)} style={{
                background: TYPE_COLORS[m.type] + '15',
                border: `1px solid ${TYPE_COLORS[m.type]}33`,
                color: TYPE_COLORS[m.type],
                padding: '4px 10px', borderRadius: 4, fontSize: 11, fontFamily: 'monospace',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4,
              }}>
                {m.nuclear_capable && '☢'} {m.name}
                <span style={{ color: '#7d8187', fontSize: 11 }}>({m.type})</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
