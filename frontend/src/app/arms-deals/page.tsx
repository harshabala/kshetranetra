'use client';

import React, { useMemo } from 'react';
import { formatApiError } from '@/lib/api-errors';
import ArmsDealTracker from '@/components/ArmsDealTracker';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  { id: "AD-001", seller: "USA", buyer: "SAU", items: ["F-15SA Strike Eagle", "Munitions Package"], value_usd_millions: 29400, year: 2020, status: "in_progress" as const, strategic_impact: "Largest single US arms deal. Strengthens Saudi air superiority in the Gulf region and counters Iranian aerial threats." },
  { id: "AD-002", seller: "USA", buyer: "TWN", items: ["F-16V Block 70 (66 units)"], value_usd_millions: 8000, year: 2020, status: "in_progress" as const, strategic_impact: "Major upgrade to Taiwan's aging fighter fleet. Signals continued US commitment to Taiwan's defense despite PRC objections." },
  { id: "AD-003", seller: "USA", buyer: "IND", items: ["MQ-9B SeaGuardian (31 units)"], value_usd_millions: 3072, year: 2024, status: "negotiating" as const, strategic_impact: "Enhances India's maritime ISR capabilities in the Indian Ocean. Deepens US-India defense cooperation under DTTI framework." },
  { id: "AD-004", seller: "FRA", buyer: "IND", items: ["Rafale F3R (36 units)"], value_usd_millions: 8700, year: 2020, status: "completed" as const, strategic_impact: "India's first western 4.5-gen fighter. Provides strategic deterrence with SCALP cruise missiles and Meteor BVR capability." },
  { id: "AD-005", seller: "RUS", buyer: "IND", items: ["S-400 Triumf (5 regiments)"], value_usd_millions: 5400, year: 2021, status: "completed" as const, strategic_impact: "Most advanced air defense India has acquired. Triggered US CAATSA sanctions debate. Covers both Pakistan and China borders." },
  { id: "AD-006", seller: "RUS", buyer: "CHN", items: ["Su-35S Flanker-E (24 units)"], value_usd_millions: 2500, year: 2020, status: "completed" as const, strategic_impact: "Provided China with advanced thrust-vectoring engines and radar technology subsequently reverse-engineered for domestic platforms." },
  { id: "AD-007", seller: "CHN", buyer: "PAK", items: ["J-10CE (25 units)"], value_usd_millions: 1500, year: 2022, status: "completed" as const, strategic_impact: "Pakistan's first Chinese 4th-gen fighter. Replaces aging F-7s and supplements JF-17 fleet against Indian Su-30MKI threat." },
  { id: "AD-008", seller: "CHN", buyer: "PAK", items: ["Type 054A/P Frigate (4 units)"], value_usd_millions: 1200, year: 2022, status: "completed" as const, strategic_impact: "Modernizes Pakistan Navy's surface fleet. Equipped with HQ-16 SAMs and anti-ship missiles for Arabian Sea operations." },
  { id: "AD-009", seller: "ISR", buyer: "IND", items: ["Barak 8 LRSAM System"], value_usd_millions: 1600, year: 2021, status: "completed" as const, strategic_impact: "Joint India-Israel developed naval air defense. Deployed on Indian Navy destroyers and carriers for fleet defense." },
  { id: "AD-010", seller: "ISR", buyer: "DEU", items: ["Arrow 3 ABM System"], value_usd_millions: 3500, year: 2023, status: "in_progress" as const, strategic_impact: "Germany's first exo-atmospheric missile defense. Part of European Sky Shield Initiative against Russian ballistic missile threat." },
  { id: "AD-011", seller: "TUR", buyer: "UKR", items: ["Bayraktar TB2 (50+ units)"], value_usd_millions: 500, year: 2022, status: "completed" as const, strategic_impact: "Game-changer in early Ukraine war. Destroyed Russian convoys and proved cost-effective MALE UAV concept in peer conflict." },
  { id: "AD-012", seller: "KOR", buyer: "POL", items: ["K2 Black Panther MBT", "K9 Thunder SPH", "FA-50 Fighter"], value_usd_millions: 14500, year: 2022, status: "in_progress" as const, strategic_impact: "Largest Korean arms export ever. Poland rapidly modernizes forces post-Ukraine invasion." },
  { id: "AD-013", seller: "KOR", buyer: "AUS", items: ["K9 Thunder SPH (30 units)"], value_usd_millions: 900, year: 2021, status: "in_progress" as const, strategic_impact: "Replaces aging M109 howitzers. Demonstrates Korean defense industry's growing global competitiveness." },
  { id: "AD-014", seller: "DEU", buyer: "NOR", items: ["Type 212CD Submarine (6 units)"], value_usd_millions: 4200, year: 2021, status: "in_progress" as const, strategic_impact: "Joint German-Norwegian submarine program. Advanced AIP submarines for North Atlantic and Arctic operations." },
  { id: "AD-015", seller: "GBR", buyer: "AUS", items: ["SSN-AUKUS Nuclear Submarine Program"], value_usd_millions: 40000, year: 2023, status: "in_progress" as const, strategic_impact: "Cornerstone of AUKUS pact. Australia's first nuclear submarines. Transforms Indo-Pacific power balance." },
  { id: "AD-016", seller: "USA", buyer: "JPN", items: ["F-35A (105 units)", "F-35B (42 units)"], value_usd_millions: 23000, year: 2020, status: "in_progress" as const, strategic_impact: "Japan becomes largest non-US F-35 operator. Major counter-China capability." },
  { id: "AD-017", seller: "USA", buyer: "POL", items: ["M1A2 SEPv3 Abrams (250 units)"], value_usd_millions: 6000, year: 2022, status: "in_progress" as const, strategic_impact: "NATO's eastern flank armor upgrade. Poland becomes one of the strongest conventional forces in Europe." },
  { id: "AD-018", seller: "FRA", buyer: "EGY", items: ["Rafale F3R (30 units)"], value_usd_millions: 4500, year: 2021, status: "completed" as const, strategic_impact: "Egypt diversifies from Russian fighters. Strengthens Franco-Egyptian military partnership." },
  { id: "AD-019", seller: "USA", buyer: "GRC", items: ["F-35A (20+20 option)"], value_usd_millions: 3800, year: 2024, status: "negotiating" as const, strategic_impact: "Greece enters 5th-gen era. Maintains Aegean air superiority over Turkey." },
  { id: "AD-020", seller: "RUS", buyer: "EGY", items: ["Su-35S (24 units)"], value_usd_millions: 2000, year: 2020, status: "cancelled" as const, strategic_impact: "Deal collapsed under US CAATSA sanctions threat. Egypt pivoted to Rafale instead." },
  { id: "AD-021", seller: "CHN", buyer: "THA", items: ["VT-4 MBT (49 units)"], value_usd_millions: 300, year: 2021, status: "completed" as const, strategic_impact: "Chinese armor enters Southeast Asian market amid Thai political tensions." },
  { id: "AD-022", seller: "FRA", buyer: "IDN", items: ["Rafale F4 (42 units)"], value_usd_millions: 8100, year: 2022, status: "in_progress" as const, strategic_impact: "Indonesia's largest fighter acquisition. Replaces planned Su-35 purchase." },
  { id: "AD-023", seller: "SWE", buyer: "BRA", items: ["JAS-39E Gripen (36 units)"], value_usd_millions: 5400, year: 2020, status: "in_progress" as const, strategic_impact: "Full technology transfer to Brazil including source code." },
  { id: "AD-024", seller: "USA", buyer: "QAT", items: ["F-15QA Advanced Eagle (36 units)"], value_usd_millions: 6500, year: 2021, status: "completed" as const, strategic_impact: "Most advanced F-15 variant ever built." },
  { id: "AD-025", seller: "ISR", buyer: "AZE", items: ["IAI Harop Loitering Munition", "LORA SRBM"], value_usd_millions: 1600, year: 2020, status: "completed" as const, strategic_impact: "Decisive in 2020 Nagorno-Karabakh War. Israeli loitering munitions destroyed Armenian air defenses." },
  { id: "AD-026", seller: "IND", buyer: "PHL", items: ["BrahMos Cruise Missile System"], value_usd_millions: 375, year: 2022, status: "completed" as const, strategic_impact: "India's first BrahMos export. Philippines deploys for South China Sea defense." },
  { id: "AD-027", seller: "TUR", buyer: "SAU", items: ["Bayraktar Akinci UCAV"], value_usd_millions: 800, year: 2024, status: "negotiating" as const, strategic_impact: "Could reshape Turkey-Saudi relations. Turkey positions as alternative defense supplier." },
  { id: "AD-028", seller: "CHN", buyer: "NGA", items: ["JF-17 Thunder Block III (12)"], value_usd_millions: 600, year: 2024, status: "negotiating" as const, strategic_impact: "China expands African defense presence. Nigeria unable to acquire Western fighters." },
  { id: "AD-029", seller: "USA", buyer: "KOR", items: ["F-35A (40 units)"], value_usd_millions: 6800, year: 2021, status: "completed" as const, strategic_impact: "South Korea's 5th-gen capability against North Korean threats." },
  { id: "AD-030", seller: "RUS", buyer: "TUR", items: ["S-400 Triumf (4 batteries)"], value_usd_millions: 2500, year: 2020, status: "completed" as const, strategic_impact: "Most consequential NATO disruption purchase. Turkey removed from F-35 program." },
];

export default function ArmsDealsPage() {
  const { data: deals, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/arms-deals', FALLBACK_DATA);

  const totalValue = useMemo(() => (deals || []).reduce((s, d) => s + d.value_usd_millions, 0), [deals]);
  const largestDeal = useMemo(() => (deals || []).reduce((max, d) => d.value_usd_millions > max.value_usd_millions ? d : max, (deals || [])[0] || FALLBACK_DATA[0]), [deals]);
  const mostActiveSeller = useMemo(() => {
    const counts: Record<string, number> = {};
    (deals || []).forEach((d) => { counts[d.seller] = (counts[d.seller] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  }, [deals]);
  const mostActiveBuyer = useMemo(() => {
    const counts: Record<string, number> = {};
    (deals || []).forEach((d) => { counts[d.buyer] = (counts[d.buyer] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  }, [deals]);

  return (
    <PageWrapper title="GLOBAL ARMS TRADE" subtitle="INTERNATIONAL DEFENSE TRADE AGREEMENTS AND STRATEGIC ACQUISITIONS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4">LADING_TRADE_LEDGER...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {/* Top summary */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-canvas-card border border-accent-breeze/20 rounded-sm p-5 flex flex-col items-center justify-center">
            <div className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm uppercase">Total Trade Value</div>
            <div className="text-ink text-2xl font-normal">${(totalValue / 1000).toFixed(1)}B</div>
          </div>
          <div className="bg-canvas-card border border-accent-sunset/20 rounded-sm p-5 flex flex-col items-center justify-center">
            <div className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm uppercase">Largest Deal</div>
            <div className="text-accent-sunset text-sm font-normal truncate w-full text-center">{largestDeal.seller} &rarr; {largestDeal.buyer}</div>
            <div className="text-body-mid text-[11px]">${(largestDeal.value_usd_millions / 1000).toFixed(1)}B</div>
          </div>
          <div className="bg-canvas-card border border-accent-twilight/20 rounded-sm p-5 flex flex-col items-center justify-center">
            <div className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm uppercase">Top Seller</div>
            <div className="text-accent-twilight text-2xl font-normal">{mostActiveSeller}</div>
          </div>
          <div className="bg-canvas-card border border-accent-dusk/20 rounded-sm p-5 flex flex-col items-center justify-center">
            <div className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm uppercase">Top Buyer</div>
            <div className="text-accent-dusk text-2xl font-normal">{mostActiveBuyer}</div>
          </div>
        </div>

        {deals && <ArmsDealTracker deals={deals} />}
      </div>
    </PageWrapper>
  );
}
