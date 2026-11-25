'use client';

import React, { useState, useMemo } from 'react';

interface Submarine {
  name: string;
  hull_number: string;
  country: string;
  class: string;
  type: 'SSN' | 'SSBN' | 'SSK' | 'SSGN';
  displacement_tons: number;
  max_depth_m: number;
  speed_kts_submerged: number;
  weapons: string[];
  reactor: string | null;
  status: 'on_patrol' | 'in_port' | 'refit' | 'training';
  home_port: string;
}

interface SubmarineTrackerProps {
  submarines: Submarine[];
}

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', IND: '🇮🇳', GBR: '🇬🇧', FRA: '🇫🇷',
  JPN: '🇯🇵', KOR: '🇰🇷', AUS: '🇦🇺', ISR: '🇮🇱', PAK: '🇵🇰',
};

const TYPE_COLORS: Record<string, string> = {
  SSN: '#00e5ff', SSBN: '#ff0040', SSK: '#00ff41', SSGN: '#ffbf00',
};

const STATUS_COLORS: Record<string, string> = {
  on_patrol: '#ff0040', in_port: '#00ff41', refit: '#ffbf00', training: '#00e5ff',
};

export default function SubmarineTracker({ submarines }: SubmarineTrackerProps) {
  const [filterCountry, setFilterCountry] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedSub, setSelectedSub] = useState<Submarine | null>(null);

  const countries = useMemo(() => Array.from(new Set(submarines.map((s) => s.country))).sort(), [submarines]);
  const types = useMemo(() => Array.from(new Set(submarines.map((s) => s.type))).sort(), [submarines]);

  const filtered = useMemo(() => {
    let result = [...submarines];
    if (filterCountry) result = result.filter((s) => s.country === filterCountry);
    if (filterType) result = result.filter((s) => s.type === filterType);
    if (filterStatus) result = result.filter((s) => s.status === filterStatus);
    return result.sort((a, b) => b.max_depth_m - a.max_depth_m);
  }, [submarines, filterCountry, filterType, filterStatus]);

  const maxDepth = 600;

  const selectStyle: React.CSSProperties = {
    background: '#000d1a', color: '#00e5ff', border: '1px solid #00e5ff33', borderRadius: 4,
    padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer',
  };

  // Fleet summary
  const fleetSummary = useMemo(() => {
    const byType: Record<string, number> = {};
    const byCountry: Record<string, number> = {};
    filtered.forEach((s) => {
      byType[s.type] = (byType[s.type] || 0) + 1;
      byCountry[s.country] = (byCountry[s.country] || 0) + 1;
    });
    return { byType, byCountry };
  }, [filtered]);

  return (
    <div style={{ background: '#000d1a', border: '1px solid #00e5ff22', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        <select aria-label="Filter submarines by country" value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} style={selectStyle}>
          <option value="">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{FLAG_EMOJIS[c] || ''} {c}</option>)}
        </select>
        <select aria-label="Filter submarines by type" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={selectStyle}>
          <option value="">All Types</option>
          {types.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select aria-label="Filter submarines by status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} style={selectStyle}>
          <option value="">All Status</option>
          <option value="on_patrol">On Patrol</option>
          <option value="in_port">In Port</option>
          <option value="refit">Refit</option>
          <option value="training">Training</option>
        </select>
      </div>

      {/* Depth profile */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ color: '#00e5ff', fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>DEPTH PROFILE — MAX OPERATING DEPTH</div>
        <svg width="100%" viewBox={`0 0 800 ${maxDepth + 60}`} style={{ display: 'block' }}>
          {/* Water gradient */}
          <defs>
            <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#001a33" />
              <stop offset="100%" stopColor="#000000" />
            </linearGradient>
          </defs>
          <rect width="800" height={maxDepth + 60} fill="url(#waterGrad)" />

          {/* Surface line */}
          <line x1="60" y1="30" x2="800" y2="30" stroke="#00e5ff22" strokeWidth={1} />
          <text x="5" y="33" fill="#00e5ff44" fontSize="11" fontFamily="monospace">0m</text>

          {/* Depth markers */}
          {[100, 200, 300, 400, 500, 600].map((d) => (
            <g key={d}>
              <line x1="60" y1={30 + d} x2="800" y2={30 + d} stroke="#00e5ff0a" strokeWidth={0.5} />
              <text x="5" y={33 + d} fill="#00e5ff33" fontSize="11" fontFamily="monospace">{d}m</text>
            </g>
          ))}

          {/* Submarines */}
          {filtered.map((sub, i) => {
            const x = 80 + (i * ((720) / Math.max(filtered.length, 1)));
            const y = 30 + sub.max_depth_m;
            const color = TYPE_COLORS[sub.type];
            const isSelected = selectedSub?.name === sub.name;
            return (
              <g key={i} style={{ cursor: 'pointer' }} onClick={() => setSelectedSub(isSelected ? null : sub)}>
                {/* Dive line */}
                <line x1={x} y1={30} x2={x} y2={y} stroke={color + '33'} strokeWidth={0.5} strokeDasharray="2,2" />
                {/* Sub icon */}
                <ellipse cx={x} cy={y} rx={isSelected ? 14 : 10} ry={isSelected ? 6 : 4}
                  fill={color + '44'} stroke={isSelected ? '#fff' : color} strokeWidth={isSelected ? 2 : 1}
                />
                {/* Label */}
                <text x={x} y={y + 14} textAnchor="middle" fill={color} fontSize="11" fontFamily="monospace">
                  {sub.hull_number}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Fleet summary */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        {Object.entries(fleetSummary.byType).map(([type, count]) => (
          <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: TYPE_COLORS[type] || '#7d8187' }} />
            <span style={{ color: '#7d8187', fontSize: 11 }}>{type}: {count}</span>
          </div>
        ))}
      </div>

      {/* Detail card */}
      {selectedSub && (
        <div style={{
          background: '#000d1a', border: `1px solid ${TYPE_COLORS[selectedSub.type]}55`,
          borderRadius: 8, padding: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 20 }}>{FLAG_EMOJIS[selectedSub.country] || ''}</span>
              <span style={{ color: '#dadbdf', fontSize: 16, fontWeight: 'bold' }}>{selectedSub.name}</span>
              <span style={{ color: '#7d8187', fontSize: 12 }}>{selectedSub.hull_number}</span>
            </div>
            <button onClick={() => setSelectedSub(null)} aria-label="Close submarine detail" style={{ background: 'transparent', border: 'none', color: '#7d8187', fontSize: 16, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 12 }}>
            {[
              { l: 'CLASS', v: selectedSub.class, c: '#00e5ff' },
              { l: 'TYPE', v: selectedSub.type, c: TYPE_COLORS[selectedSub.type] },
              { l: 'DISPLACEMENT', v: `${selectedSub.displacement_tons.toLocaleString()} tons`, c: '#ffbf00' },
              { l: 'MAX DEPTH', v: `${selectedSub.max_depth_m}m`, c: '#ff0040' },
              { l: 'SPEED (SUBMERGED)', v: `${selectedSub.speed_kts_submerged} kts`, c: '#00ff41' },
              { l: 'REACTOR', v: selectedSub.reactor || 'Diesel-Electric/AIP', c: '#aa66ff' },
              { l: 'STATUS', v: selectedSub.status.replace('_', ' ').toUpperCase(), c: STATUS_COLORS[selectedSub.status] },
              { l: 'HOME PORT', v: selectedSub.home_port, c: '#7d8187' },
            ].map((s) => (
              <div key={s.l}>
                <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>{s.l}</div>
                <div style={{ color: s.c, fontSize: 12, marginTop: 2 }}>{s.v}</div>
              </div>
            ))}
          </div>
          <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>WEAPONS LOADOUT</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {selectedSub.weapons.map((w) => (
              <span key={w} style={{ background: '#00e5ff11', color: '#00e5ff', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{w}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
