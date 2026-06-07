'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import AllianceNetwork from '@/components/AllianceNetwork';

import { useApiData } from '@/hooks/useApiData';

const FALLBACK_ALLIANCE_DATA = [
  {
    "id": "nato",
    "name": "NATO",
    "member_countries": ["USA", "GBR", "FRA", "DEU", "CAN", "ITA", "TUR", "POL", "ESP", "NLD", "NOR", "GRC", "FIN", "SWE", "BEL", "CZE", "HUN", "PRT", "DNK", "ROU"],
    "combined_budget": 1300,
    "combined_personnel": 3500000,
    "mutual_defense": true,
    "formed_year": 1949,
    "headquarters": "Brussels, Belgium"
  },
  {
    "id": "sco",
    "name": "SCO",
    "member_countries": ["CHN", "RUS", "IND", "PAK", "IRN", "KAZ", "UZB", "KGZ", "TJK"],
    "combined_budget": 350,
    "combined_personnel": 5000000,
    "mutual_defense": false,
    "formed_year": 2001,
    "headquarters": "Beijing, China"
  },
  {
    "id": "aukus",
    "name": "AUKUS",
    "member_countries": ["USA", "GBR", "AUS"],
    "combined_budget": 950,
    "combined_personnel": 1600000,
    "mutual_defense": true,
    "formed_year": 2021,
    "headquarters": "Rotating"
  },
  {
    "id": "quad",
    "name": "QUAD",
    "member_countries": ["USA", "JPN", "IND", "AUS"],
    "combined_budget": 1100,
    "combined_personnel": 4800000,
    "mutual_defense": false,
    "formed_year": 2007,
    "headquarters": "Rotating"
  },
  {
    "id": "csto",
    "name": "CSTO",
    "member_countries": ["RUS", "BLR", "KAZ", "KGZ", "TJK", "ARM"],
    "combined_budget": 70,
    "combined_personnel": 1200000,
    "mutual_defense": true,
    "formed_year": 1992,
    "headquarters": "Moscow, Russia"
  },
  {
    "id": "five-eyes",
    "name": "Five Eyes",
    "member_countries": ["USA", "GBR", "CAN", "AUS", "NZL"],
    "combined_budget": 900,
    "combined_personnel": 1600000,
    "mutual_defense": true,
    "formed_year": 1946,
    "headquarters": "Intelligence Sharing Protocol"
  }
];

export default function AllianceNetworkPage() {
  const { data: rawAlliances, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/alliances-deep', []);

  const allianceData = rawAlliances && rawAlliances.length > 0
    ? rawAlliances.map(a => ({
        id: a.alliance_id.replace('all_', ''),
        name: a.name.includes('(') ? a.name.split(' (')[0] : a.name,
        member_countries: a.key_members || [],
        combined_budget: typeof a.combined_defense_budget_estimate === 'number' 
          ? Math.round(a.combined_defense_budget_estimate / 1e9) 
          : 0,
        combined_personnel: 0, // Not provided in deep data
        mutual_defense: a.type.toLowerCase().includes('collective defense'),
        formed_year: a.established_year,
        headquarters: "Information Classified"
      }))
    : FALLBACK_ALLIANCE_DATA;

  const totalBudget = allianceData.reduce((sum, a) => sum + a.combined_budget, 0);
  const mutualDefenseCount = allianceData.filter(a => a.mutual_defense).length;

  return (
    <PageWrapper title="ALLIANCE NETWORK" subtitle="GEOSTRATEGIC BLOCS // DEFENSE ARCHITECTURE GRAPH" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">
        {loading && <div className="text-ink animate-pulse font-mono py-2 uppercase text-[10px]">MAPPING_ALLIANCE_NODES...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[10px]">NODE_SYSTE_ERROR: {error}</div>}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-4 border border-accent-breeze/20 bg-canvas-card">
            <div className="text-[10px] text-body-mid uppercase">Active Blocs</div>
            <div className="text-xl font-normal">{allianceData.length}</div>
          </div>
          <div className="p-4 border border-accent-breeze/20 bg-canvas-card">
            <div className="text-[10px] text-body-mid uppercase">Mutual Defense</div>
            <div className="text-xl font-normal">{mutualDefenseCount}</div>
          </div>
          <div className="p-4 border border-accent-breeze/20 bg-canvas-card">
            <div className="text-[10px] text-body-mid uppercase">Network Coverage</div>
            <div className="text-xl font-normal uppercase">Multi-Polar</div>
          </div>
          <div className="p-4 border border-accent-breeze/20 bg-canvas-card">
            <div className="text-[10px] text-body-mid uppercase">Data Integrity</div>
            <div className="text-xl font-normal text-accent-twilight">SECURE</div>
          </div>
        </div>

        <div className="text-xs text-ink/60 flex items-center gap-2 mb-2">
          <span className="animate-pulse">●</span> INTERACTIVE GRAPH: SELECT BLOC NODE FOR DETAILED INTELLIGENCE
        </div>

        <AllianceNetwork alliances={allianceData} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          <div className="p-4 border border-accent-breeze/10 bg-canvas">
            <h3 className="text-xs font-normal text-ink uppercase mb-3 tracking-caption-mono-sm leading-none">Bloc Composition Analysis</h3>
            <div className="space-y-3">
              {allianceData.map(a => (
                <div key={a.id} className="flex justify-between items-center bg-white/5 p-2 border-l-2 border-accent-breeze">
                  <span className="text-xs font-normal uppercase">{a.name}</span>
                  <div className="flex gap-4 text-[10px]">
                    <span className="text-body-mid italic">{a.member_countries.length} NATIONS</span>
                    <span className="text-ink">${a.combined_budget}B</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 border border-accent-breeze/10 bg-canvas">
            <h3 className="text-xs font-normal text-ink uppercase mb-3 tracking-caption-mono-sm leading-none">Strategic Footnote</h3>
            <p className="text-[10px] text-body-mid leading-relaxed italic">
              Alliances listed reflect official military and intelligence cooperation frameworks as of 2025. Overlapping memberships (e.g., USA in NATO, QUAD, AUKUS, Five Eyes) create high-density intersection points in the geostrategic network. Combined personnel includes active duty and standby reserve forces designated for joint operations.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
