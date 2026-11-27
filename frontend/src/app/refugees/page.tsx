'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState, useMemo } from 'react';

interface RefugeeCrisis { name: string; origin_country: string; refugees_m: number; idps_m: number; main_destinations: string[]; cause: string; start_year: number; status: 'active' | 'protracted' | 'stabilizing'; humanitarian_needs: string[]; }

const STATUS_COLORS: Record<string, string> = { active: HUD.red, protracted: '#ff7a17', stabilizing: HUD.green };

const FALLBACK_CRISES: RefugeeCrisis[] = [
  { name: 'Ukraine Crisis', origin_country: 'UKR', refugees_m: 6.5, idps_m: 3.7, main_destinations: ['POL', 'DEU', 'CZE', 'GBR', 'ESP', 'ITA'], cause: 'Russian invasion (Feb 2022)', start_year: 2022, status: 'active', humanitarian_needs: ['Winterization', 'MHPSS', 'Education', 'Housing', 'Mine action'] },
  { name: 'Syrian Refugee Crisis', origin_country: 'SYR', refugees_m: 6.5, idps_m: 6.9, main_destinations: ['TUR', 'LBN', 'JOR', 'DEU', 'IRQ'], cause: 'Civil war (2011-present)', start_year: 2011, status: 'protracted', humanitarian_needs: ['Food security', 'Healthcare', 'Education', 'Resettlement'] },
  { name: 'Afghan Displacement', origin_country: 'AFG', refugees_m: 6.1, idps_m: 3.2, main_destinations: ['PAK', 'IRN', 'DEU', 'TUR'], cause: 'Taliban takeover (2021), decades of conflict', start_year: 2001, status: 'protracted', humanitarian_needs: ['Food crisis', 'Womens rights', 'Healthcare', 'Economic collapse'] },
  { name: 'Venezuelan Exodus', origin_country: 'VEN', refugees_m: 7.7, idps_m: 0, main_destinations: ['COL', 'PER', 'BRA', 'CHL', 'ECU', 'USA'], cause: 'Economic collapse, political crisis', start_year: 2014, status: 'active', humanitarian_needs: ['Legal status', 'Employment', 'Healthcare', 'Education'] },
  { name: 'Sudanese Crisis', origin_country: 'SDN', refugees_m: 2.1, idps_m: 9.1, main_destinations: ['TCD', 'EGY', 'SSD', 'ETH', 'CAF'], cause: 'RSF-SAF civil war (April 2023)', start_year: 2023, status: 'active', humanitarian_needs: ['Famine prevention', 'Medical aid', 'Protection', 'Shelter'] },
  { name: 'Myanmar Displacement', origin_country: 'MMR', refugees_m: 1.3, idps_m: 2.7, main_destinations: ['BGD', 'THA', 'MYS', 'IND'], cause: 'Military coup (2021), Rohingya persecution', start_year: 2017, status: 'protracted', humanitarian_needs: ['Camp conditions', 'Repatriation', 'Statelessness', 'Food'] },
  { name: 'Somali Displacement', origin_country: 'SOM', refugees_m: 0.8, idps_m: 3.8, main_destinations: ['KEN', 'ETH', 'YEM', 'UGA'], cause: 'Al-Shabaab, drought, clan conflict', start_year: 1991, status: 'protracted', humanitarian_needs: ['Drought response', 'Food security', 'Protection', 'Healthcare'] },
  { name: 'DRC Crisis', origin_country: 'COD', refugees_m: 1.0, idps_m: 7.0, main_destinations: ['UGA', 'BDI', 'TZA', 'RWA', 'ZMB'], cause: 'M23 rebellion, ethnic conflict, resource wars', start_year: 1996, status: 'active', humanitarian_needs: ['Protection from armed groups', 'Food', 'WASH', 'Education'] },
  { name: 'Palestinian Displacement', origin_country: 'PSE', refugees_m: 6.0, idps_m: 1.9, main_destinations: ['JOR', 'LBN', 'SYR', 'UNRWA camps'], cause: 'Israel-Palestine conflict, Gaza war 2023-24', start_year: 1948, status: 'active', humanitarian_needs: ['Ceasefire', 'Reconstruction', 'UNRWA funding', 'Medical aid'] },
  { name: 'Eritrean Exodus', origin_country: 'ERI', refugees_m: 0.6, idps_m: 0, main_destinations: ['ETH', 'SDN', 'DEU', 'SWE', 'ISR'], cause: 'Indefinite military conscription, authoritarian rule', start_year: 2001, status: 'protracted', humanitarian_needs: ['Resettlement', 'Protection', 'Legal status', 'Psychosocial support'] },
];

export default function RefugeePage() {
  // No backend seed covers displacement yet; the page used to fetch
  // /api/infrastructure, whose rows are pipelines and ports, not crises.
  const crisesData = FALLBACK_CRISES;
  const [selectedCrisis, setSelectedCrisis] = useState<RefugeeCrisis | null>(null);
  const totalRefugees = useMemo(() => crisesData.reduce((s, c) => s + c.refugees_m, 0), [crisesData]);
  const totalIDPs = useMemo(() => crisesData.reduce((s, c) => s + c.idps_m, 0), [crisesData]);
  const maxPop = useMemo(() => Math.max(...crisesData.map((c) => c.refugees_m + c.idps_m)), [crisesData]);

  return (
    <div style={{ background: HUD.bg, minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#dadbdf' }}>
      <h1 style={{ color: HUD.amber, fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>DISPLACEMENT & REFUGEE TRACKER</h1>
      <p style={{ color: '#7d8187', textAlign: 'center', fontSize: 12, marginBottom: 4 }}>Global forced displacement crises and humanitarian needs</p>
      <p style={{ color: '#7d8187', textAlign: 'center', fontSize: 11, marginBottom: 24 }}>Curated reference figures; no live feed.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'TOTAL REFUGEES', value: `${totalRefugees.toFixed(1)}M`, color: HUD.red },
          { label: 'TOTAL IDPs', value: `${totalIDPs.toFixed(1)}M`, color: '#ff7a17' },
          { label: 'ACTIVE CRISES', value: crisesData.filter((c) => c.status === 'active').length, color: HUD.amber },
        ].map((s) => (
          <div key={s.label} style={{ background: '#191919', border: `1px solid ${HUD.amber}15`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        {[...crisesData].sort((a, b) => (b.refugees_m + b.idps_m) - (a.refugees_m + a.idps_m)).map((crisis) => {
          const isSelected = selectedCrisis?.name === crisis.name;
          const totalPop = crisis.refugees_m + crisis.idps_m;
          const refPct = (crisis.refugees_m / maxPop) * 100;
          const idpPct = (crisis.idps_m / maxPop) * 100;
          const color = STATUS_COLORS[crisis.status];
          return (
            <div key={crisis.name} role="button" tabIndex={0} aria-label={`Inspect refugee crisis ${crisis.name}`} onClick={() => setSelectedCrisis(isSelected ? null : crisis)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedCrisis(isSelected ? null : crisis); } }} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" style={{ background: '#191919', border: `1px solid ${color}22`, borderRadius: 8, padding: 14, cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ color: '#dadbdf', fontSize: 13, fontWeight: 'bold' }}>{crisis.name}</span>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ color, fontSize: 11, textTransform: 'uppercase' }}>{crisis.status}</span>
                  <span style={{ color: '#7d8187', fontSize: 11 }}>{totalPop.toFixed(1)}M displaced</span>
                </div>
              </div>
              <div style={{ display: 'flex', height: 10, borderRadius: 4, overflow: 'hidden', background: HUD.bg, marginBottom: 4 }}>
                <div style={{ width: `${refPct}%`, background: `${HUD.red}88` }} title="Refugees" />
                <div style={{ width: `${idpPct}%`, background: '#ff880088' }} title="IDPs" />
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#7d8187' }}>
                <span>Refugees: <span style={{ color: HUD.red }}>{crisis.refugees_m}M</span></span>
                <span>IDPs: <span style={{ color: '#ff7a17' }}>{crisis.idps_m}M</span></span>
                <span>Since: <span style={{ color: HUD.amber }}>{crisis.start_year}</span></span>
              </div>
              {isSelected && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.5, marginBottom: 8 }}>Cause: {crisis.cause}</div>
                  <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>MAIN DESTINATIONS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                    {crisis.main_destinations.map((d) => <span key={d} style={{ background: `${HUD.cyan}11`, color: HUD.cyan, padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{d}</span>)}
                  </div>
                  <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>HUMANITARIAN NEEDS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {crisis.humanitarian_needs.map((n) => <span key={n} style={{ background: `${HUD.red}11`, color: '#ff7a17', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{n}</span>)}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
