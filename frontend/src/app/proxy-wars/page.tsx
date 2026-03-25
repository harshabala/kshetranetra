'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import ProxyWarMap from '@/components/ProxyWarMap';

const CONFLICTS = [
  { name: "Yemen Civil War", region: "Middle East", parties: [{ name: "Saudi-UAE Coalition", backers: ["USA", "GBR"], role: "state_actor" as const }, { name: "Ansar Allah (Houthis)", backers: ["IRN", "Hezbollah"], role: "insurgent" as const }, { name: "Hadi Government", backers: ["SAU", "UAE"], role: "state_actor" as const }], weapons_supplied: ["F-15SA", "Shahed-136", "Burkan-2 SRBM", "Patriot PAC-3"], casualties_est: "377,000+", status: "de_escalating" as const, start_year: 2014 },
  { name: "Syrian Civil War", region: "Middle East", parties: [{ name: "Syrian Gov", backers: ["RUS", "IRN"], role: "state_actor" as const }, { name: "SDF / YPG", backers: ["USA"], role: "militia" as const }, { name: "HTS (Opposition)", backers: ["TUR", "QAT"], role: "insurgent" as const }], weapons_supplied: ["S-300/400", "Bayraktar TB2", "TOW ATGM", "Kalibr", "T-90"], casualties_est: "500,000+ killed", status: "active" as const, start_year: 2011 },
  { name: "Libyan Conflict", region: "North Africa", parties: [{ name: "GNU Tripoli", backers: ["TUR", "QAT"], role: "state_actor" as const }, { name: "LNA (Haftar)", backers: ["EGY", "UAE", "RUS"], role: "militia" as const }], weapons_supplied: ["Bayraktar TB2", "Wing Loong II", "Pantsir-S1"], casualties_est: "50,000+", status: "frozen" as const, start_year: 2014 },
  { name: "Ukraine-Russia War", region: "Europe", parties: [{ name: "Ukraine", backers: ["USA", "EU", "GBR"], role: "state_actor" as const }, { name: "Russia", backers: ["PRK", "IRN"], role: "state_actor" as const }, { name: "DPR/LPR", backers: ["RUS"], role: "proxy" as const }], weapons_supplied: ["HIMARS", "Patriot", "Leopard 2", "F-16", "Shahed-136", "KN-23"], casualties_est: "500,000+ military", status: "active" as const, start_year: 2014 },
  { name: "Sudan Civil War", region: "East Africa", parties: [{ name: "SAF (Army)", backers: ["EGY", "IRN"], role: "state_actor" as const }, { name: "RSF", backers: ["UAE", "RUS"], role: "militia" as const }], weapons_supplied: ["Iranian drones", "UAE armored vehicles", "Wagner advisors"], casualties_est: "15,000+ killed", status: "escalating" as const, start_year: 2023 },
  { name: "Myanmar Civil War", region: "Southeast Asia", parties: [{ name: "Junta (SAC)", backers: ["RUS", "CHN"], role: "state_actor" as const }, { name: "EAOs", backers: ["CHN"], role: "insurgent" as const }, { name: "NUG/PDF", backers: [], role: "insurgent" as const }], weapons_supplied: ["MiG-29", "Yak-130", "Small arms"], casualties_est: "50,000+", status: "escalating" as const, start_year: 2021 },
  { name: "Somalia Al-Shabaab", region: "East Africa", parties: [{ name: "Somali Gov", backers: ["USA", "AMISOM"], role: "state_actor" as const }, { name: "Al-Shabaab", backers: ["Al-Qaeda"], role: "insurgent" as const }], weapons_supplied: ["MQ-9 Reaper", "Turkish TB2", "AK pattern"], casualties_est: "500,000+", status: "active" as const, start_year: 2007 },
  { name: "Mali / Sahel Crisis", region: "West Africa", parties: [{ name: "Mali Junta", backers: ["RUS"], role: "state_actor" as const }, { name: "Wagner", backers: ["RUS"], role: "proxy" as const }, { name: "JNIM/ISGS", backers: ["AQ", "ISIS"], role: "insurgent" as const }], weapons_supplied: ["Mi-24 Hind", "BTR-82A"], casualties_est: "30,000+", status: "escalating" as const, start_year: 2012 },
  { name: "Gaza Israel-Hamas", region: "Middle East", parties: [{ name: "Israel (IDF)", backers: ["USA"], role: "state_actor" as const }, { name: "Hamas", backers: ["IRN", "QAT"], role: "insurgent" as const }, { name: "PIJ", backers: ["IRN"], role: "proxy" as const }], weapons_supplied: ["F-35I", "Iron Dome", "Qassam rockets", "JDAM"], casualties_est: "45,000+ Palestinian", status: "active" as const, start_year: 2023 },
  { name: "Lebanon Hezbollah-Israel", region: "Middle East", parties: [{ name: "Hezbollah", backers: ["IRN"], role: "proxy" as const }, { name: "Israel", backers: ["USA"], role: "state_actor" as const }], weapons_supplied: ["Fateh-110", "Kornet ATGM", "Iron Dome", "F-35I"], casualties_est: "4,000+", status: "de_escalating" as const, start_year: 1982 },
];

export default function ProxyWarsPage() {
  const activeCount = useMemo(() => CONFLICTS.filter((c) => c.status === 'active' || c.status === 'escalating').length, []);
  const mostInvolved = useMemo(() => {
    const counts: Record<string, number> = {};
    CONFLICTS.forEach((c) => c.parties.forEach((p) => p.backers.forEach((b) => counts[b] = (counts[b] || 0) + 1)));
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';
  }, []);

  return (
    <PageWrapper title="PROXY WAR NETWORK" subtitle="STATE-BACKED CONFLICTS & INDIRECT WARFARE TRACKING">
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="hud-panel p-6 border border-[#ff0040]/20 text-center">
            <div className="text-[10px] text-gray-500 tracking-widest uppercase mb-2">Active Conflicts</div>
            <div className="text-2xl font-bold text-[#ff0040] font-mono">{activeCount}</div>
          </div>
          <div className="hud-panel p-6 border border-[#ffbf00]/20 text-center">
            <div className="text-[10px] text-gray-500 tracking-widest uppercase mb-2">Most Involved Backer</div>
            <div className="text-2xl font-bold text-[#ffbf00] font-mono">{mostInvolved}</div>
          </div>
          <div className="hud-panel p-6 border border-[#00e5ff]/20 text-center">
            <div className="text-[10px] text-gray-500 tracking-widest uppercase mb-2">Total Monitored</div>
            <div className="text-2xl font-bold text-[#00e5ff] font-mono">{CONFLICTS.length}</div>
          </div>
        </div>

        <div className="hud-panel p-8 bg-black/40 border border-white/5">
           <ProxyWarMap conflicts={CONFLICTS} />
        </div>
      </div>
    </PageWrapper>
  );
}
