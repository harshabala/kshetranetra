'use client';

import React, { useState, useMemo } from 'react';

interface NotableOp {
  name: string;
  year: number;
  location: string;
  outcome: string;
}

interface SOFUnit {
  name: string;
  country: string;
  branch: string;
  established: number;
  personnel_est: string;
  specializations: string[];
  notable_operations: NotableOp[];
  equipment: string[];
  motto: string;
  selection_rate_pct: number | null;
}

interface SpecialOperationsProps {
  units: SOFUnit[];
}

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', RUS: '🇷🇺', GBR: '🇬🇧', IND: '🇮🇳', PAK: '🇵🇰', ISR: '🇮🇱',
  FRA: '🇫🇷', AUS: '🇦🇺', TUR: '🇹🇷',
};

const SPEC_COLORS: Record<string, string> = {
  CT: '#ff0040', HVT: '#ff7a17', DA: '#ffbf00', SR: '#00e5ff',
  UW: '#aa66ff', COIN: '#00ff41', 'hostage rescue': '#ff6b9d', maritime: '#0088ff',
};

const OUTCOME_COLORS: Record<string, string> = {
  success: '#00ff41', 'partial success': '#ffbf00', failure: '#ff0040', classified: '#7d8187',
  ongoing: '#00e5ff',
};

export default function SpecialOperations({ units }: SpecialOperationsProps) {
  const [filterCountry, setFilterCountry] = useState('');
  const [filterSpec, setFilterSpec] = useState('');
  const [sortBy, setSortBy] = useState<'established' | 'name'>('established');
  const [expandedEquip, setExpandedEquip] = useState<string | null>(null);

  const countries = useMemo(() => Array.from(new Set(units.map((u) => u.country))).sort(), [units]);
  const allSpecs = useMemo(() => Array.from(new Set(units.flatMap((u) => u.specializations))).sort(), [units]);

  const filtered = useMemo(() => {
    let result = [...units];
    if (filterCountry) result = result.filter((u) => u.country === filterCountry);
    if (filterSpec) result = result.filter((u) => u.specializations.includes(filterSpec));
    result.sort((a, b) => sortBy === 'established' ? a.established - b.established : a.name.localeCompare(b.name));
    return result;
  }, [units, filterCountry, filterSpec, sortBy]);

  const selectStyle: React.CSSProperties = {
    background: '#191919', color: '#00ff41', border: '1px solid #00330055', borderRadius: 4,
    padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer',
  };

  return (
    <div style={{ fontFamily: 'monospace' }}>
      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <select aria-label="Filter special operations by country" value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} style={selectStyle}>
          <option value="">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{FLAG_EMOJIS[c] || ''} {c}</option>)}
        </select>
        <select aria-label="Filter special operations by specialization" value={filterSpec} onChange={(e) => setFilterSpec(e.target.value)} style={selectStyle}>
          <option value="">All Specializations</option>
          {allSpecs.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select aria-label="Sort special operations" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'established' | 'name')} style={selectStyle}>
          <option value="established">Sort: Year Founded</option>
          <option value="name">Sort: Name</option>
        </select>
      </div>

      {/* Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 16 }}>
        {filtered.map((unit) => (
          <div key={unit.name} style={{
            background: '#0a0a0a', border: '1px solid #00330044', borderRadius: 8,
            padding: 20, transition: 'border-color 0.3s',
          }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 20 }}>{FLAG_EMOJIS[unit.country] || ''}</span>
              <div>
                <div style={{ color: '#dadbdf', fontSize: 14, fontWeight: 'bold' }}>{unit.name}</div>
                <span style={{ background: '#003300', color: '#00ff41', padding: '1px 6px', borderRadius: 3, fontSize: 11 }}>{unit.branch}</span>
              </div>
            </div>

            {/* Motto */}
            <div style={{ color: '#7d8187', fontSize: 11, fontStyle: 'italic', marginBottom: 10 }}>
              &quot;{unit.motto}&quot;
            </div>

            {/* Established + Personnel */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 10, fontSize: 11 }}>
              <span style={{ color: '#7d8187' }}>EST: <span style={{ color: '#ffbf00' }}>{unit.established}</span></span>
              <span style={{ color: '#7d8187' }}>PERS: <span style={{ color: '#00e5ff' }}>{unit.personnel_est}</span></span>
            </div>

            {/* Specializations */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
              {unit.specializations.map((spec) => (
                <span key={spec} style={{
                  background: (SPEC_COLORS[spec] || '#7d8187') + '22',
                  color: SPEC_COLORS[spec] || '#7d8187',
                  padding: '2px 8px', borderRadius: 3, fontSize: 11, fontWeight: 'bold',
                }}>{spec}</span>
              ))}
            </div>

            {/* Selection rate gauge */}
            {unit.selection_rate_pct !== null && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>SELECTION RATE</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1, background: '#191919', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                    <div style={{
                      width: `${unit.selection_rate_pct}%`,
                      height: '100%',
                      background: unit.selection_rate_pct < 10 ? '#ff0040' : unit.selection_rate_pct < 30 ? '#ffbf00' : '#00ff41',
                      borderRadius: 4,
                    }} />
                  </div>
                  <span style={{ color: '#ff0040', fontSize: 11, fontWeight: 'bold' }}>{unit.selection_rate_pct}%</span>
                </div>
              </div>
            )}

            {/* Notable ops timeline */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 6 }}>NOTABLE OPERATIONS</div>
              {unit.notable_operations.map((op, j) => (
                <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', borderLeft: '2px solid #003300', paddingLeft: 10, marginLeft: 4 }}>
                  <span style={{ color: '#ffbf00', fontSize: 11, minWidth: 32 }}>{op.year}</span>
                  <span style={{ color: '#dadbdf', fontSize: 11, flex: 1 }}>{op.name}</span>
                  <span style={{
                    background: (OUTCOME_COLORS[op.outcome.toLowerCase()] || '#7d8187') + '22',
                    color: OUTCOME_COLORS[op.outcome.toLowerCase()] || '#7d8187',
                    padding: '1px 6px', borderRadius: 3, fontSize: 11, fontWeight: 'bold',
                    textTransform: 'uppercase',
                  }}>{op.outcome}</span>
                </div>
              ))}
            </div>

            {/* Equipment (expandable) */}
            <div>
              <button
                onClick={() => setExpandedEquip(expandedEquip === unit.name ? null : unit.name)}
                style={{
                  background: 'transparent', border: 'none', color: '#00ff41',
                  fontSize: 11, cursor: 'pointer', fontFamily: 'monospace', padding: 0,
                  letterSpacing: 1,
                }}
              >
                {expandedEquip === unit.name ? '▼' : '▶'} EQUIPMENT ({unit.equipment.length})
              </button>
              {expandedEquip === unit.name && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
                  {unit.equipment.map((eq) => (
                    <span key={eq} style={{ background: '#003300', color: '#00ff41', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{eq}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
