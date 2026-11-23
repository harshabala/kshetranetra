'use client'

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import { PoliticalMap } from '@/components/PoliticalMap';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_COUNTRIES = [
  { code: "USA", name: "United States", alliance: "NATO", threat_level: "LOW", military_strength_rank: 1 },
  { code: "RUS", name: "Russia", alliance: "CSTO", threat_level: "SEVERE", military_strength_rank: 2 },
  { code: "CHN", name: "China", alliance: "SCO", threat_level: "HIGH", military_strength_rank: 3 },
  { code: "IND", name: "India", alliance: "Quad", threat_level: "GUARDED", military_strength_rank: 4 },
  { code: "GBR", name: "United Kingdom", alliance: "NATO", threat_level: "LOW", military_strength_rank: 5 },
  { code: "KOR", name: "South Korea", alliance: "Non-Aligned", threat_level: "ELEVATED", military_strength_rank: 6 },
  { code: "JPN", name: "Japan", alliance: "Quad", threat_level: "ELEVATED", military_strength_rank: 7 },
  { code: "FRA", name: "France", alliance: "NATO", threat_level: "LOW", military_strength_rank: 8 },
  { code: "PAK", name: "Pakistan", alliance: "SCO", threat_level: "HIGH", military_strength_rank: 9 },
  { code: "TUR", name: "Turkey", alliance: "NATO", threat_level: "ELEVATED", military_strength_rank: 10 },
  { code: "ITA", name: "Italy", alliance: "NATO", threat_level: "LOW", military_strength_rank: 11 },
  { code: "DEU", name: "Germany", alliance: "NATO", threat_level: "LOW", military_strength_rank: 12 },
  { code: "EGY", name: "Egypt", alliance: "Non-Aligned", threat_level: "ELEVATED", military_strength_rank: 13 },
  { code: "AUS", name: "Australia", alliance: "AUKUS", threat_level: "LOW", military_strength_rank: 14 },
  { code: "ISR", name: "Israel", alliance: "Non-Aligned", threat_level: "SEVERE", military_strength_rank: 15 },
  { code: "IRN", name: "Iran", alliance: "SCO", threat_level: "SEVERE", military_strength_rank: 16 },
  { code: "BRA", name: "Brazil", alliance: "Non-Aligned", threat_level: "LOW", military_strength_rank: 17 },
  { code: "SAU", name: "Saudi Arabia", alliance: "Non-Aligned", threat_level: "ELEVATED", military_strength_rank: 18 },
  { code: "POL", name: "Poland", alliance: "NATO", threat_level: "ELEVATED", military_strength_rank: 19 },
  { code: "TWN", name: "Taiwan", alliance: "Non-Aligned", threat_level: "HIGH", military_strength_rank: 20 },
  { code: "ESP", name: "Spain", alliance: "NATO", threat_level: "LOW", military_strength_rank: 21 },
  { code: "NOR", name: "Norway", alliance: "NATO", threat_level: "GUARDED", military_strength_rank: 22 },
  { code: "CAN", name: "Canada", alliance: "NATO", threat_level: "LOW", military_strength_rank: 23 },
  { code: "PRK", name: "North Korea", alliance: "CSTO", threat_level: "SEVERE", military_strength_rank: 24 },
  { code: "IRQ", name: "Iraq", alliance: "Non-Aligned", threat_level: "HIGH", military_strength_rank: 25 },
  { code: "BLR", name: "Belarus", alliance: "CSTO", threat_level: "HIGH", military_strength_rank: 26 },
  { code: "GRC", name: "Greece", alliance: "NATO", threat_level: "GUARDED", military_strength_rank: 27 },
  { code: "ROM", name: "Romania", alliance: "NATO", threat_level: "GUARDED", military_strength_rank: 28 },
  { code: "NGA", name: "Nigeria", alliance: "Non-Aligned", threat_level: "ELEVATED", military_strength_rank: 29 },
  { code: "ZAF", name: "South Africa", alliance: "Non-Aligned", threat_level: "LOW", military_strength_rank: 30 }
];

const FALLBACK_ALLIANCES = [
  { name: "NATO", members: FALLBACK_COUNTRIES.filter(c => c.alliance === 'NATO').length, budget_b: 1200, personnel_m: 3.5 },
  { name: "CSTO", members: FALLBACK_COUNTRIES.filter(c => c.alliance === 'CSTO').length, budget_b: 75, personnel_m: 1.4 },
  { name: "SCO", members: FALLBACK_COUNTRIES.filter(c => c.alliance === 'SCO').length, budget_b: 340, personnel_m: 3.8 },
  { name: "Quad", members: FALLBACK_COUNTRIES.filter(c => c.alliance === 'Quad').length, budget_b: 130, personnel_m: 1.6 },
  { name: "AUKUS", members: FALLBACK_COUNTRIES.filter(c => c.alliance === 'AUKUS').length, budget_b: 30, personnel_m: 0.08 },
  { name: "Non-Aligned", members: FALLBACK_COUNTRIES.filter(c => c.alliance === 'Non-Aligned').length, budget_b: 210, personnel_m: 2.5 }
];

const ALLIANCE_COLORS: Record<string, string> = {
  NATO: '#3b82f6', CSTO: '#ef4444', SCO: '#f97316',
  Quad: '#06b6d4', AUKUS: '#a855f7', 'Non-Aligned': '#6b7280'
};

export default function WorldMapPage() {
  const { data: apiData, loading, error, apiError, isDemoData } = useApiData('/api/active-conflicts', { countries: FALLBACK_COUNTRIES, alliances: FALLBACK_ALLIANCES });
  const countriesData = apiData?.countries ?? FALLBACK_COUNTRIES;
  const alliances = apiData?.alliances ?? FALLBACK_ALLIANCES;

  return (
    <div className="min-h-screen bg-canvas p-8 space-y-6 font-mono">
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="border-b border-hairline pb-6">
        <div className="text-accent-breeze text-xs font-normal tracking-caption-mono-sm mb-2 uppercase">Geopolitical Intelligence</div>
        <h1 className="text-4xl md:text-5xl font-normal text-ink tracking-tighter uppercase">Strategic World Map</h1>
        <p className="text-body-mid text-sm mt-2 italic">Alliance mapping, military strength positioning, and threat level assessment for 30 nations.</p>
      </div>

      <PoliticalMap countries={countriesData} />

      {/* Alliance Summary Table */}
      <div className="bg-canvas border border-hairline rounded-sm overflow-hidden">
        <div className="p-3 bg-canvas-soft border-b border-hairline">
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Alliance Membership & Combined Strength</span>
        </div>
        <table className="w-full">
          <thead>
            <tr className="border-b border-hairline">
              <th className="text-left text-[11px] text-body-mid font-normal uppercase p-3">Alliance</th>
              <th className="text-center text-[11px] text-body-mid font-normal uppercase p-3">Members</th>
              <th className="text-center text-[11px] text-body-mid font-normal uppercase p-3">Combined Budget ($B)</th>
              <th className="text-center text-[11px] text-body-mid font-normal uppercase p-3">Combined Personnel (M)</th>
              <th className="text-left text-[11px] text-body-mid font-normal uppercase p-3">Member Nations</th>
            </tr>
          </thead>
          <tbody>
            {alliances.map(a => (
              <tr key={a.name} className="border-b border-slate-900 hover:bg-canvas-card/20">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ALLIANCE_COLORS[a.name] }} />
                    <span className="text-[11px] font-normal text-ink">{a.name}</span>
                  </div>
                </td>
                <td className="p-3 text-center text-[11px] font-normal text-ink">{a.members}</td>
                <td className="p-3 text-center text-[11px] font-normal text-ink">${a.budget_b}B</td>
                <td className="p-3 text-center text-[11px] font-normal text-ink">{a.personnel_m}M</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1">
                    {countriesData.filter(c => c.alliance === a.name).map(c => (
                      <span key={c.code} className="text-[11px] text-body-mid bg-canvas-card px-1.5 py-0.5 rounded">{c.code}</span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
