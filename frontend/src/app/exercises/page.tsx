'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useMemo } from 'react';
import MilitaryExercises from '@/components/MilitaryExercises';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  { name: "Malabar", type: "multilateral" as const, participants: ["USA", "IND", "JPN", "AUS"], location: "Western Pacific", start_date: "2024-10-15", duration_days: 14, forces_involved: "4 carrier groups, 20+ warships", objectives: ["ASW drills", "CSG operations", "Interoperability"], significance: "Quad naval exercise demonstrating Indo-Pacific coalition power.", response_from: [{ country: "CHN", reaction: "PLA Navy shadowed with Type 052D destroyer" }] },
  { name: "RIMPAC 2024", type: "multilateral" as const, participants: ["USA", "JPN", "AUS", "KOR", "CAN", "GBR", "FRA", "IND"], location: "Hawaii", start_date: "2024-06-27", duration_days: 30, forces_involved: "29 nations, 25K personnel, 40 ships", objectives: ["Combined operations", "SINKEX", "Amphibious landing", "ASW"], significance: "World's largest naval exercise. China excluded since 2018.", response_from: [{ country: "CHN", reaction: "Deployed intel ship near Hawaii" }] },
  { name: "Steadfast Defender", type: "multilateral" as const, participants: ["USA", "GBR", "DEU", "FRA", "POL", "NOR"], location: "Northern Europe / Baltic", start_date: "2024-01-22", duration_days: 120, forces_involved: "90K troops, 50 warships, 80 aircraft", objectives: ["Article 5 defense", "Eastern flank reinforcement"], significance: "Largest NATO exercise since Cold War.", response_from: [{ country: "RUS", reaction: "Placed Western MD on alert. Nuclear exercise near Finland." }] },
  { name: "Zapad 2024", type: "bilateral" as const, participants: ["RUS", "BLR"], location: "Belarus / Western Russia", start_date: "2024-09-10", duration_days: 7, forces_involved: "20K troops, nuclear exercise component", objectives: ["Western front defense", "Tactical nuclear readiness"], significance: "Russia's western strategic exercise.", response_from: [{ country: "POL", reaction: "Raised eastern readiness" }] },
  { name: "Vostok 2024", type: "multilateral" as const, participants: ["RUS", "CHN", "IND", "MNG"], location: "Russian Far East", start_date: "2024-08-12", duration_days: 7, forces_involved: "50K troops, Chinese PLA contingent", objectives: ["Far East defense", "China-Russia cooperation"], significance: "Demonstrates Russia-China military alignment.", response_from: [{ country: "JPN", reaction: "Scrambled fighters" }] },
  { name: "Keen Sword", type: "bilateral" as const, participants: ["USA", "JPN"], location: "Japan / W. Pacific", start_date: "2024-10-28", duration_days: 12, forces_involved: "30K US-Japan forces, F-35s", objectives: ["Japan defense", "Island defense", "IMD"], significance: "Primary US-Japan exercise. Taiwan contingency focus.", response_from: [{ country: "CHN", reaction: "Exercise near Senkaku Islands" }] },
  { name: "Cobra Gold", type: "multilateral" as const, participants: ["USA", "THA", "JPN", "KOR", "IDN", "SGP"], location: "Thailand", start_date: "2024-02-27", duration_days: 14, forces_involved: "10K personnel", objectives: ["Jungle warfare", "HADR", "Peacekeeping"], significance: "Oldest US exercise in Asia-Pacific.", response_from: [] },
  { name: "Red Flag 24-1", type: "multilateral" as const, participants: ["USA", "GBR", "AUS", "JPN"], location: "Nellis AFB, Nevada", start_date: "2024-01-22", duration_days: 21, forces_involved: "150+ aircraft, F-35, F-22", objectives: ["Air combat", "SEAD", "Electronic warfare"], significance: "Premier air combat exercise. First Japanese F-35 participation.", response_from: [] },
  { name: "Balikatan 2024", type: "bilateral" as const, participants: ["USA", "PHL", "AUS"], location: "Philippines", start_date: "2024-04-22", duration_days: 19, forces_involved: "16.7K personnel, Typhon missile", objectives: ["Territorial defense", "First Typhon deployment"], significance: "Largest ever. First US Typhon deployment to Philippines.", response_from: [{ country: "CHN", reaction: "Condemned Typhon. Live-fire near Scarborough." }] },
  { name: "Garuda Shakti IX", type: "bilateral" as const, participants: ["IND", "IDN"], location: "West Java, Indonesia", start_date: "2024-11-18", duration_days: 14, forces_involved: "Army SF and infantry, 400 troops", objectives: ["Jungle warfare", "CT operations"], significance: "India-Indonesia defense ties amid SCS concerns.", response_from: [] },
  { name: "JIMEX 2024", type: "bilateral" as const, participants: ["IND", "JPN"], location: "Bay of Bengal", start_date: "2024-06-10", duration_days: 7, forces_involved: "INS Vikrant, JS Izumo with F-35B", objectives: ["Carrier ops", "ASW", "Air defense"], significance: "First F-35B ops alongside Indian MiG-29K.", response_from: [] },
  { name: "Yudh Abhyas", type: "bilateral" as const, participants: ["IND", "USA"], location: "Alaska, USA", start_date: "2024-09-09", duration_days: 14, forces_involved: "1K troops, Arctic training", objectives: ["Cold weather ops", "Joint patrolling"], significance: "US-India army exercise. Alaska Arctic warfare focus.", response_from: [] },
  { name: "Cope India 2024", type: "bilateral" as const, participants: ["IND", "USA"], location: "Kalaikunda, India", start_date: "2024-08-05", duration_days: 14, forces_involved: "F-15E, Su-30MKI, Rafale, Tejas", objectives: ["DACT", "Aerial refueling", "SEAD"], significance: "Premier US-India air combat exercise.", response_from: [] },
  { name: "Pitch Black 2024", type: "multilateral" as const, participants: ["AUS", "USA", "IND", "JPN", "FRA", "GBR"], location: "Northern Territory, Australia", start_date: "2024-07-12", duration_days: 21, forces_involved: "20 nations, 140 aircraft", objectives: ["Large force air ops", "Counter-air", "Night ops"], significance: "Australia's flagship air exercise. India Rafale first participation.", response_from: [] },
  { name: "Northern Edge 2024", type: "unilateral" as const, participants: ["USA"], location: "Alaska", start_date: "2024-05-06", duration_days: 14, forces_involved: "150 aircraft, F-22, E-3 AWACS", objectives: ["Joint force integration", "Arctic readiness"], significance: "US Pacific air power demonstration.", response_from: [{ country: "RUS", reaction: "Tu-95s flew near Alaska ADIZ" }] },
  { name: "Eagle Resolve 2024", type: "multilateral" as const, participants: ["USA", "SAU", "UAE", "QAT", "KWT"], location: "Kuwait / Persian Gulf", start_date: "2024-03-18", duration_days: 14, forces_involved: "5K US-GCC forces, Patriot batteries", objectives: ["Air-missile defense", "Counter-UAS", "Maritime security"], significance: "Premier US-GCC exercise. Counter-drone focus amid Red Sea crisis.", response_from: [{ country: "IRN", reaction: "IRGC counter-exercise in Strait of Hormuz" }] },
];

export default function ExercisesPage() {
  const { data: exercises, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/exercises', FALLBACK_DATA);

  const multiCount = useMemo(() => (exercises || []).filter((e) => e.type === 'multilateral').length, [exercises]);
  const totalParticipants = useMemo(() => new Set((exercises || []).flatMap((e) => e.participants)).size, [exercises]);

  return (
    <PageWrapper title="MILITARY EXERCISES — 2024" subtitle="GLOBAL MILITARY EXERCISES AND THEIR STRATEGIC IMPLICATIONS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4 uppercase">MONITORING_ORBAT_MOVEMENTS...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase">INTEL_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20 mt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'TOTAL EXERCISES', value: (exercises || []).length, color: HUD.green },
            { label: 'MULTILATERAL', value: multiCount, color: HUD.cyan },
            { label: 'NATIONS INVOLVED', value: totalParticipants, color: HUD.amber },
          ].map((s) => (
            <div key={s.label} className="bg-canvas-card border border-hairline rounded-sm p-6 text-center">
              <div className="text-body-mid text-[10px] uppercase font-normal tracking-caption-mono-sm leading-none mb-2">{s.label}</div>
              <div style={{ color: s.color }} className="text-3xl font-normal mt-2 leading-none">{s.value}</div>
            </div>
          ))}
        </div>

        {exercises && <MilitaryExercises exercises={exercises} />}
      </div>
    </PageWrapper>
  );
}
