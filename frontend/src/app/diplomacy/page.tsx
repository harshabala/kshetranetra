'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useMemo } from 'react';
import DiplomaticRelations from '@/components/DiplomaticRelations';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  { country_a: 'USA', country_b: 'GBR', status: 'allied' as const, treaties: ['NATO', 'Five Eyes', 'AUKUS'], trade_volume_b: 273, key_issues: ['Ukraine support', 'Indo-Pacific strategy'] },
  { country_a: 'USA', country_b: 'JPN', status: 'allied' as const, treaties: ['US-Japan Security Treaty', 'Quad'], trade_volume_b: 225, key_issues: ['Taiwan contingency', 'Okinawa bases'] },
  { country_a: 'USA', country_b: 'KOR', status: 'allied' as const, treaties: ['Mutual Defense Treaty'], trade_volume_b: 169, key_issues: ['DPRK deterrence', 'THAAD deployment'] },
  { country_a: 'USA', country_b: 'AUS', status: 'allied' as const, treaties: ['AUKUS', 'ANZUS', 'Five Eyes', 'Quad'], trade_volume_b: 48, key_issues: ['SSN transfer', 'China competition'] },
  { country_a: 'USA', country_b: 'IND', status: 'friendly' as const, treaties: ['Quad', 'BECA', 'LEMOA', 'COMCASA'], trade_volume_b: 191, key_issues: ['Defense tech transfer', 'Russia sanctions'] },
  { country_a: 'USA', country_b: 'ISR', status: 'allied' as const, treaties: ['MOU on Security Assistance'], trade_volume_b: 50, key_issues: ['Gaza conflict', 'Iran nuclear'] },
  { country_a: 'USA', country_b: 'CHN', status: 'tense' as const, treaties: ['Phase 1 Trade Deal (partial)'], trade_volume_b: 758, key_issues: ['Taiwan', 'Tech decoupling', 'SCS', 'Tariffs'] },
  { country_a: 'USA', country_b: 'RUS', status: 'hostile' as const, treaties: ['New START (suspended)'], trade_volume_b: 12, key_issues: ['Ukraine war', 'Nuclear arms control', 'NATO expansion'] },
  { country_a: 'USA', country_b: 'IRN', status: 'hostile' as const, treaties: [], trade_volume_b: 0, key_issues: ['Nuclear program', 'Proxy wars', 'Sanctions'] },
  { country_a: 'USA', country_b: 'PRK', status: 'hostile' as const, treaties: [], trade_volume_b: 0, key_issues: ['Nuclear weapons', 'ICBM tests', 'Sanctions'] },
  { country_a: 'CHN', country_b: 'RUS', status: 'friendly' as const, treaties: ['Comprehensive Strategic Partnership'], trade_volume_b: 240, key_issues: ['Taiwan, Western sanctions circumvention', 'Military cooperation'] },
  { country_a: 'CHN', country_b: 'PAK', status: 'allied' as const, treaties: ['CPEC', 'All-Weather Strategic Partnership'], trade_volume_b: 31, key_issues: ['CPEC security', 'Balochistan', 'India counter'] },
  { country_a: 'CHN', country_b: 'IND', status: 'tense' as const, treaties: [], trade_volume_b: 136, key_issues: ['LAC standoff', 'Arunachal Pradesh', 'Trade imbalance'] },
  { country_a: 'CHN', country_b: 'JPN', status: 'tense' as const, treaties: [], trade_volume_b: 318, key_issues: ['Senkaku/Diaoyu Islands', 'Taiwan contingency', 'EEZ disputes'] },
  { country_a: 'CHN', country_b: 'TWN', status: 'hostile' as const, treaties: [], trade_volume_b: 166, key_issues: ['Reunification/independence', 'Military pressure', 'Semiconductors'] },
  { country_a: 'IND', country_b: 'PAK', status: 'hostile' as const, treaties: ['Indus Waters Treaty', 'Simla Agreement'], trade_volume_b: 2, key_issues: ['Kashmir', 'Cross-border terrorism', 'Nuclear posture'] },
  { country_a: 'IND', country_b: 'JPN', status: 'friendly' as const, treaties: ['Special Strategic Partnership', 'Quad', 'JIMEX'], trade_volume_b: 22, key_issues: ['Defense cooperation', 'Infrastructure', 'China counter'] },
  { country_a: 'IND', country_b: 'RUS', status: 'friendly' as const, treaties: ['Special & Privileged Strategic Partnership'], trade_volume_b: 65, key_issues: ['S-400 purchase', 'Oil imports', 'Ukraine neutrality'] },
  { country_a: 'RUS', country_b: 'UKR', status: 'at_war' as const, treaties: [], trade_volume_b: 0, key_issues: ['Active war since 2022', 'Territorial integrity', 'NATO aspirations'] },
  { country_a: 'SAU', country_b: 'IRN', status: 'tense' as const, treaties: ['Beijing Agreement 2023'], trade_volume_b: 1, key_issues: ['Yemen proxy war', 'Oil competition', 'Sectarian rivalry'] },
  { country_a: 'ISR', country_b: 'IRN', status: 'hostile' as const, treaties: [], trade_volume_b: 0, key_issues: ['Nuclear program', 'Proxy conflicts', 'Direct strikes 2024'] },
  { country_a: 'TUR', country_b: 'GRC', status: 'tense' as const, treaties: ['NATO (both members)'], trade_volume_b: 5, key_issues: ['Aegean disputes', 'Cyprus', 'EEZ claims'] },
  { country_a: 'GBR', country_b: 'FRA', status: 'allied' as const, treaties: ['NATO', 'Lancaster House Treaties'], trade_volume_b: 110, key_issues: ['Channel migration', 'Defense cooperation', 'Post-Brexit relations'] },
  { country_a: 'JPN', country_b: 'KOR', status: 'friendly' as const, treaties: ['US-facilitated trilateral'], trade_volume_b: 73, key_issues: ['Historical grievances', 'DPRK cooperation', 'Dokdo/Takeshima'] },
  { country_a: 'USA', country_b: 'SAU', status: 'friendly' as const, treaties: ['Petrodollar agreement', 'Arms sales MOU'], trade_volume_b: 45, key_issues: ['Oil production', 'OPEC+', 'Human rights', 'Iran containment'] },
];

export default function DiplomacyPage() {
  const { data: relations, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/diplomacy', FALLBACK_DATA);

  const alliedCount = useMemo(() => (relations || []).filter((r) => r.status === 'allied').length, [relations]);
  const hostileCount = useMemo(() => (relations || []).filter((r) => r.status === 'hostile' || r.status === 'at_war').length, [relations]);

  return (
    <PageWrapper title="DIPLOMATIC RELATIONS MATRIX" subtitle="BILATERAL RELATIONSHIP STATUS, TREATIES, AND KEY STRATEGIC ISSUES" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4 uppercase">DECRYPTING_DIPLOMATIC_CABLES...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4">DECRYPTION_FAILED: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'RELATIONSHIPS', value: (relations || []).length, color: HUD.green },
            { label: 'ALLIED PAIRS', value: alliedCount, color: HUD.cyan },
            { label: 'HOSTILE/AT WAR', value: hostileCount, color: HUD.red },
          ].map((s) => (
            <div key={s.label} className="bg-canvas-card border border-hairline rounded-sm p-6 text-center">
              <div className="text-body-mid text-[11px] uppercase font-normal tracking-caption-mono-sm leading-none mb-2">{s.label}</div>
              <div style={{ color: s.color }} className="text-3xl font-normal mt-2 leading-none">{s.value}</div>
            </div>
          ))}
        </div>

        {relations && <DiplomaticRelations relations={relations} />}
      </div>
    </PageWrapper>
  );
}
