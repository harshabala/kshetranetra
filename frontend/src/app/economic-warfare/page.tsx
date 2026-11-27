'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState, useMemo } from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface EconWeapon {
  name: string;
  wielder: string;
  target: string;
  type: 'sanctions' | 'trade_war' | 'currency_war' | 'energy_weapon' | 'tech_embargo' | 'debt_trap';
  sector_affected: string;
  estimated_impact_b: number;
  start_year: number;
  status: 'active' | 'escalating' | 'resolved';
  description: string;
}

const TYPE_COLORS: Record<string, string> = { sanctions: HUD.red, trade_war: HUD.amber, currency_war: HUD.cyan, energy_weapon: '#ff7a17', tech_embargo: '#aa66ff', debt_trap: HUD.green };
const STATUS_COLORS: Record<string, string> = { active: HUD.red, escalating: '#ff7a17', resolved: HUD.green };

const FALLBACK_WEAPONS: EconWeapon[] = [
  { name: 'US-China Tech War', wielder: 'USA', target: 'CHN', type: 'tech_embargo', sector_affected: 'Semiconductors & AI', estimated_impact_b: 620, start_year: 2019, status: 'escalating', description: 'Export controls on advanced chips, EDA tools, and AI accelerators. CHIPS Act funding for reshoring. ASML restricted from selling EUV to China.' },
  { name: 'Russia SWIFT Sanctions', wielder: 'USA/EU', target: 'RUS', type: 'sanctions', sector_affected: 'Financial Services', estimated_impact_b: 300, start_year: 2022, status: 'active', description: 'Major Russian banks disconnected from SWIFT. Central bank assets frozen ($300B+). Triggered pivot to yuan-denominated trade.' },
  { name: 'EU Energy Embargo on Russia', wielder: 'EU', target: 'RUS', type: 'energy_weapon', sector_affected: 'Oil & Gas', estimated_impact_b: 180, start_year: 2022, status: 'active', description: 'Russian oil price cap at $60/bbl. Embargo on Russian coal, pipeline gas phased reduction. Nord Stream sabotage accelerated cut.' },
  { name: 'US-China Tariff War', wielder: 'USA', target: 'CHN', type: 'trade_war', sector_affected: 'Manufacturing & Agriculture', estimated_impact_b: 450, start_year: 2018, status: 'active', description: 'Tariffs up to 60% on $300B+ of Chinese goods. Retaliatory Chinese tariffs on US agriculture. Partial Phase 1 deal in 2020.' },
  { name: 'China Rare Earth Leverage', wielder: 'CHN', target: 'USA/JPN/EU', type: 'trade_war', sector_affected: 'Defense & Electronics', estimated_impact_b: 50, start_year: 2010, status: 'active', description: 'China controls 60%+ of rare earth mining and 85%+ of processing. Export restrictions threatened during trade tensions.' },
  { name: 'BRI Debt Diplomacy', wielder: 'CHN', target: 'LKA/KEN/PAK/ZMB', type: 'debt_trap', sector_affected: 'Infrastructure', estimated_impact_b: 385, start_year: 2013, status: 'active', description: 'Belt & Road loans creating dependency. Hambantota Port leased to China for 99 years. Pakistan CPEC $62B debt concerns.' },
  { name: 'Saudi Oil Price War 2020', wielder: 'SAU', target: 'RUS', type: 'energy_weapon', sector_affected: 'Oil & Gas', estimated_impact_b: 100, start_year: 2020, status: 'resolved', description: 'Saudi flooded market with cheap oil after OPEC+ talks collapsed. Oil crashed to -$37/bbl. US shale producers bankrupted.' },
  { name: 'Russia Gas Coercion (Europe)', wielder: 'RUS', target: 'EU', type: 'energy_weapon', sector_affected: 'Natural Gas', estimated_impact_b: 200, start_year: 2021, status: 'active', description: 'Russia weaponized gas supplies pre-invasion. Nord Stream 1 flows cut. EU gas prices spiked 10x. Accelerated LNG pivot.' },
  { name: 'Iran Oil Sanctions', wielder: 'USA', target: 'IRN', type: 'sanctions', sector_affected: 'Oil & Gas', estimated_impact_b: 50, start_year: 2018, status: 'active', description: 'Secondary sanctions on entities buying Iranian oil. Reduced exports from 2.5M to ~500K bpd. Iran sells at deep discounts to China.' },
  { name: 'DPRK Maximum Pressure', wielder: 'USA/UN', target: 'PRK', type: 'sanctions', sector_affected: 'Cross-sector', estimated_impact_b: 8, start_year: 2017, status: 'active', description: 'Comprehensive sanctions on coal, iron, textiles, seafood. Banking restrictions. 90% of DPRK trade sanctioned. Kim regime survival via illicit networks.' },
];

export default function EconomicWarfarePage() {
  const [filterType, setFilterType] = useState('');
  const [selectedWeapon, setSelectedWeapon] = useState<EconWeapon | null>(null);
  const { data: weapons, loading, error, apiError, isDemoData } = useApiData<EconWeapon[]>('/api/asymmetric', FALLBACK_WEAPONS);
  const allWeapons = weapons ?? FALLBACK_WEAPONS;

  const filtered = useMemo(() => filterType ? allWeapons.filter((w) => w.type === filterType) : allWeapons, [filterType, allWeapons]);
  const totalImpact = useMemo(() => allWeapons.reduce((s, w) => s + w.estimated_impact_b, 0), [allWeapons]);

  return (
    <PageWrapper title="ECONOMIC WARFARE" subtitle="SANCTIONS, TRADE WARS, & GEO-ECONOMIC COERCION MONITORING" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'ACTIVE CAMPAIGNS', value: allWeapons.filter((w) => w.status !== 'resolved').length, color: HUD.red },
          { label: 'EST. TOTAL IMPACT', value: `$${totalImpact}B`, color: HUD.amber },
          { label: 'TYPES', value: new Set(allWeapons.map((w) => w.type)).size, color: HUD.cyan },
        ].map((s) => (
          <div key={s.label} style={{ background: '#191919', border: `1px solid ${HUD.amber}15`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 16 }}>
        <select aria-label="Filter economic warfare by type" value={filterType} onChange={(e) => setFilterType(e.target.value)} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" style={{ background: '#191919', color: HUD.amber, border: `1px solid ${HUD.amber}33`, borderRadius: 4, padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer' }}>
          <option value="">All Types</option>
          {Object.keys(TYPE_COLORS).map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </select>
      </div>

      {/* Impact bar chart */}
      <div style={{ marginBottom: 24 }}>
        {filtered.sort((a, b) => b.estimated_impact_b - a.estimated_impact_b).map((w) => {
          const pct = (w.estimated_impact_b / 620) * 100;
          const isSelected = selectedWeapon?.name === w.name;
          return (
            <div key={w.name} role="button" tabIndex={0} aria-label={`Inspect ${w.name}`} onClick={() => setSelectedWeapon(isSelected ? null : w)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedWeapon(isSelected ? null : w); } }} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze rounded-sm" style={{ marginBottom: 6, cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                <span style={{ color: '#7d8187', fontSize: 11, width: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.name}</span>
                <div style={{ flex: 1, background: '#191919', borderRadius: 3, height: 16, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: TYPE_COLORS[w.type] + '77', borderRadius: 3 }} />
                </div>
                <span style={{ color: TYPE_COLORS[w.type], fontSize: 11, minWidth: 50, textAlign: 'right' }}>${w.estimated_impact_b}B</span>
              </div>
              {isSelected && (
                <div style={{ background: '#191919', border: `1px solid ${TYPE_COLORS[w.type]}33`, borderRadius: 6, padding: 12, marginTop: 4, marginBottom: 4 }}>
                  <div style={{ display: 'flex', gap: 16, marginBottom: 8, fontSize: 11, flexWrap: 'wrap' }}>
                    <span style={{ color: '#7d8187' }}>WIELDER: <span style={{ color: '#ff7a17' }}>{w.wielder}</span></span>
                    <span style={{ color: '#7d8187' }}>TARGET: <span style={{ color: HUD.cyan }}>{w.target}</span></span>
                    <span style={{ color: '#7d8187' }}>SINCE: <span style={{ color: HUD.amber }}>{w.start_year}</span></span>
                    <span style={{ color: '#7d8187' }}>STATUS: <span style={{ color: STATUS_COLORS[w.status] }}>{w.status.toUpperCase()}</span></span>
                  </div>
                  <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.6 }}>{w.description}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      </div>
    </PageWrapper>
  );
}
