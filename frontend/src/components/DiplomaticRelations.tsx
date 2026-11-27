'use client';

import React, { useState, useMemo } from 'react';
import { FilterSelect } from '@/components/ui';

interface Relation {
  country_a: string;
  country_b: string;
  status: 'allied' | 'friendly' | 'neutral' | 'tense' | 'hostile' | 'at_war';
  treaties: string[];
  trade_volume_b: number;
  key_issues: string[];
}

interface DiplomaticRelationsProps { relations: Relation[]; }

const STATUS_COLORS: Record<string, string> = {
  allied: '#00ff41', friendly: '#00e5ff', neutral: '#7d8187', tense: '#ffbf00', hostile: '#ff7a17', at_war: '#ff0040',
};
const STATUS_ORDER = ['allied', 'friendly', 'neutral', 'tense', 'hostile', 'at_war'];

export default function DiplomaticRelations({ relations }: DiplomaticRelationsProps) {
  const [filterCountry, setFilterCountry] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const countries = useMemo(() => {
    const set = new Set<string>();
    relations.forEach((r) => { set.add(r.country_a); set.add(r.country_b); });
    return Array.from(set).sort();
  }, [relations]);

  const filtered = useMemo(() => {
    let result = [...relations];
    if (filterCountry) result = result.filter((r) => r.country_a === filterCountry || r.country_b === filterCountry);
    if (filterStatus) result = result.filter((r) => r.status === filterStatus);
    return result.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
  }, [relations, filterCountry, filterStatus]);

  // Matrix view
  const matrixCountries = useMemo(() => filterCountry ? [filterCountry, ...countries.filter((c) => c !== filterCountry)] : countries.slice(0, 12), [countries, filterCountry]);
  const getRelation = (a: string, b: string) => relations.find((r) => (r.country_a === a && r.country_b === b) || (r.country_a === b && r.country_b === a));

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <FilterSelect label="Filter diplomatic relations by country" value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Countries</option>{countries.map((c) => <option key={c} value={c}>{c}</option>)}</FilterSelect>
        <FilterSelect label="Filter diplomatic relations by status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Status</option>{STATUS_ORDER.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</FilterSelect>
      </div>

      {/* Heat matrix */}
      <div style={{ overflowX: 'auto', marginBottom: 24 }}>
        <div style={{ display: 'grid', gridTemplateColumns: `60px repeat(${matrixCountries.length}, 1fr)`, gap: 1, minWidth: matrixCountries.length * 40 }}>
          <div />
          {matrixCountries.map((c) => <div key={c} style={{ color: '#7d8187', fontSize: 11, textAlign: 'center', padding: 2, transform: 'rotate(-45deg)', transformOrigin: 'bottom left', height: 40 }}>{c}</div>)}
          {matrixCountries.map((row) => (
            <React.Fragment key={row}>
              <div style={{ color: '#7d8187', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 4 }}>{row}</div>
              {matrixCountries.map((col) => {
                if (row === col) return <div key={col} style={{ background: '#212327', borderRadius: 2, minHeight: 20 }} />;
                const rel = getRelation(row, col);
                const color = rel ? STATUS_COLORS[rel.status] : '#222';
                return <div key={col} style={{ background: color + '44', borderRadius: 2, minHeight: 20, cursor: rel ? 'pointer' : 'default' }} title={rel ? `${row}↔${col}: ${rel.status}` : ''} />;
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        {STATUS_ORDER.map((s) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: STATUS_COLORS[s] }} />
            <span style={{ color: '#7d8187', fontSize: 11, textTransform: 'capitalize' }}>{s.replace('_', ' ')}</span>
          </div>
        ))}
      </div>

      {/* Relations list */}
      <div style={{ display: 'grid', gap: 8 }}>
        {filtered.slice(0, 20).map((r, i) => {
          const color = STATUS_COLORS[r.status];
          return (
            <div key={i} style={{ background: '#191919', border: `1px solid ${color}22`, borderRadius: 6, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#dadbdf', fontSize: 12 }}>{r.country_a}</span>
                  <span style={{ color: '#7d8187' }}>↔</span>
                  <span style={{ color: '#dadbdf', fontSize: 12 }}>{r.country_b}</span>
                  <span style={{ background: color + '22', color, padding: '1px 8px', borderRadius: 3, fontSize: 11, fontWeight: 'bold', textTransform: 'uppercase' }}>{r.status.replace('_', ' ')}</span>
                </div>
                <span style={{ color: '#00ff41', fontSize: 11 }}>Trade: ${r.trade_volume_b}B</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 4 }}>
                {r.treaties.map((t) => <span key={t} style={{ background: '#00e5ff11', color: '#00e5ff', padding: '1px 6px', borderRadius: 3, fontSize: 11 }}>{t}</span>)}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {r.key_issues.map((k) => <span key={k} style={{ color: '#ff7a17', fontSize: 11 }}>• {k}</span>)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
