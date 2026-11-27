'use client';

import React, { useState, useMemo } from 'react';

export interface Sanction {
  target_entity: string;
  target_country: string;
  imposed_by: string[];
  type: 'economic' | 'financial' | 'travel_ban' | 'arms_embargo' | 'trade' | 'sectoral';
  sector: string;
  date_imposed: string;
  status: 'active' | 'lifted' | 'modified';
  description: string;
  impact_level: 'critical' | 'high' | 'medium' | 'low';
}

export interface SanctionsTrackerProps { sanctions: Sanction[]; }

const TYPE_COLORS: Record<string, string> = { economic: '#ff0040', financial: '#ffbf00', travel_ban: '#aa66ff', arms_embargo: '#ff7a17', trade: '#00e5ff', sectoral: '#00ff41' };
const IMPACT_COLORS: Record<string, string> = { critical: '#ff0040', high: '#ff7a17', medium: '#ffbf00', low: '#00ff41' };

export default function SanctionsTracker({ sanctions = [] }: SanctionsTrackerProps) {
  const [filterCountry, setFilterCountry] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterImpact, setFilterImpact] = useState('');
  const [selectedSanction, setSelectedSanction] = useState<Sanction | null>(null);

  const countries = useMemo(() => Array.from(new Set(sanctions.map((s) => s.target_country))).sort(), [sanctions]);

  const filtered = useMemo(() => {
    let result = [...sanctions];
    if (filterCountry) result = result.filter((s) => s.target_country === filterCountry);
    if (filterType) result = result.filter((s) => s.type === filterType);
    if (filterImpact) result = result.filter((s) => s.impact_level === filterImpact);
    return result;
  }, [sanctions, filterCountry, filterType, filterImpact]);

  const selectStyle: React.CSSProperties = { background: '#191919', color: '#00ff41', border: '1px solid #00ff4133', borderRadius: 4, padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer' };

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #ff004033', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <select aria-label="Filter sanctions by target country" value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} style={selectStyle}><option value="">All Targets</option>{countries.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select aria-label="Filter sanctions by type" value={filterType} onChange={(e) => setFilterType(e.target.value)} style={selectStyle}><option value="">All Types</option>{Object.keys(TYPE_COLORS).map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select>
        <select aria-label="Filter sanctions by impact level" value={filterImpact} onChange={(e) => setFilterImpact(e.target.value)} style={selectStyle}><option value="">All Impact</option>{Object.keys(IMPACT_COLORS).map((i) => <option key={i} value={i}>{i}</option>)}</select>
      </div>

      {/* Sanctions list */}
      <div style={{ display: 'grid', gap: 8 }}>
        {filtered.map((s, i) => {
          const isSelected = selectedSanction === s;
          return (
            <div key={i} role="button" tabIndex={0} aria-expanded={isSelected} aria-label={`Toggle details for ${s.target_entity}`} onClick={() => setSelectedSanction(isSelected ? null : s)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedSanction(isSelected ? null : s); } }} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" style={{ background: '#191919', border: `1px solid ${TYPE_COLORS[s.type]}22`, borderRadius: 6, padding: 12, cursor: 'pointer', transition: 'border-color 0.2s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 4, background: IMPACT_COLORS[s.impact_level] }} />
                  <span style={{ color: '#dadbdf', fontSize: 12, fontWeight: 'bold' }}>{s.target_entity}</span>
                  <span style={{ color: '#7d8187', fontSize: 11 }}>({s.target_country})</span>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ background: TYPE_COLORS[s.type] + '22', color: TYPE_COLORS[s.type], padding: '1px 6px', borderRadius: 3, fontSize: 11, textTransform: 'uppercase' }}>{s.type.replace('_', ' ')}</span>
                  <span style={{ color: s.status === 'active' ? '#ff0040' : '#00ff41', fontSize: 11 }}>{s.status.toUpperCase()}</span>
                </div>
              </div>
              {isSelected && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginBottom: 8 }}>
                    <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>SECTOR</div><div style={{ color: '#00e5ff', fontSize: 11 }}>{s.sector}</div></div>
                    <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>DATE</div><div style={{ color: '#ffbf00', fontSize: 11 }}>{s.date_imposed}</div></div>
                    <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>IMPACT</div><div style={{ color: IMPACT_COLORS[s.impact_level], fontSize: 11, textTransform: 'uppercase' }}>{s.impact_level}</div></div>
                  </div>
                  <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>IMPOSED BY</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>{s.imposed_by.map((b) => <span key={b} style={{ background: '#ff004011', color: '#ff7a17', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{b}</span>)}</div>
                  <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.6 }}>{s.description}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
