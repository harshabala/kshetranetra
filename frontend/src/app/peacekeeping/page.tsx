'use client';

import React from 'react';
import PeacekeepingDashboard from '@/components/PeacekeepingDashboard';

const missionsData = [
  {
    "mission_name": "MONUSCO",
    "country": "DRC",
    "mandate_start": "1999",
    "personnel": { "troops": 12000, "police": 2000, "civilian": 3000 },
    "contributing_countries": ["IND", "PAK", "BGD", "ZAF", "URY"],
    "annual_budget_usd_millions": 1100,
    "mandate_summary": "Protection of civilians and support to state institutions.",
    "challenges": ["Armed groups in East", "Logistical difficulties", "Public protests"],
    "effectiveness_rating": 4
  },
  {
    "mission_name": "UNMISS",
    "country": "South Sudan",
    "mandate_start": "2011",
    "personnel": { "troops": 13000, "police": 1500, "civilian": 2500 },
    "contributing_countries": ["RWA", "IND", "ETH", "NPL", "CHN"],
    "annual_budget_usd_millions": 1200,
    "mandate_summary": "Maintenance of peace and security through civilian protection.",
    "challenges": ["Election delays", "Inter-communal violence", "Flood displacement"],
    "effectiveness_rating": 5
  },
  {
    "mission_name": "UNIFIL",
    "country": "Lebanon",
    "mandate_start": "1978",
    "personnel": { "troops": 10000, "police": 0, "civilian": 800 },
    "contributing_countries": ["IDN", "ITA", "IND", "GHA", "FRA", "ESP"],
    "annual_budget_usd_millions": 500,
    "mandate_summary": "Monitor cessation of hostilities and support Lebanese Army.",
    "challenges": ["Blue Line escalations", "restricted movement", "Political gridlock"],
    "effectiveness_rating": 6
  },
  {
    "mission_name": "MINUSCA",
    "country": "Central African Republic",
    "mandate_start": "2014",
    "personnel": { "troops": 11000, "police": 2000, "civilian": 1500 },
    "contributing_countries": ["RWA", "BGD", "PAK", "EGY", "SEN"],
    "annual_budget_usd_millions": 1050,
    "mandate_summary": "Security, protection of civilians and human rights monitoring.",
    "challenges": ["Remote territory", "State authority absence", "Armed groups"],
    "effectiveness_rating": 5
  },
  {
    "mission_name": "UNDOF",
    "country": "Golan (Israel/Syria)",
    "mandate_start": "1974",
    "personnel": { "troops": 1200, "police": 0, "civilian": 150 },
    "contributing_countries": ["IND", "NPL", "URY", "FJI", "IRL"],
    "annual_budget_usd_millions": 65,
    "mandate_summary": "Supervise disengagement and maintenance of ceasefire.",
    "challenges": ["Syrian civil war spillover", "Technical violations"],
    "effectiveness_rating": 8
  },
  {
    "mission_name": "UNISFA",
    "country": "Abyei",
    "mandate_start": "2011",
    "personnel": { "troops": 3000, "police": 500, "civilian": 200 },
    "contributing_countries": ["ETH", "GHA", "VNM", "CHN", "PAK"],
    "annual_budget_usd_millions": 260,
    "mandate_summary": "Maintain security and protect civilians in Abyei region.",
    "challenges": ["Status impasse", "Sudan conflict impact"],
    "effectiveness_rating": 7
  },
  {
    "mission_name": "UNFICYP",
    "country": "Cyprus",
    "mandate_start": "1964",
    "personnel": { "troops": 800, "police": 70, "civilian": 150 },
    "contributing_countries": ["GBR", "ARG", "SVK", "HUN"],
    "annual_budget_usd_millions": 55,
    "mandate_summary": "Maintain buffer zone and prevent recurrence of fighting.",
    "challenges": ["Long-term political stalemate", "Varosha property issues"],
    "effectiveness_rating": 9
  },
  {
    "mission_name": "MINURSO",
    "country": "Western Sahara",
    "mandate_start": "1991",
    "personnel": { "troops": 240, "police": 0, "civilian": 250 },
    "contributing_countries": ["CHN", "EGY", "RUS", "PAK", "FRA"],
    "annual_budget_usd_millions": 60,
    "mandate_summary": "Monitor ceasefire and organize referendum.",
    "challenges": ["Referendum deadlock", "Ceasefire breach 2020"],
    "effectiveness_rating": 4
  },
  {
    "mission_name": "UNMIK",
    "country": "Kosovo",
    "mandate_start": "1999",
    "personnel": { "troops": 0, "police": 10, "civilian": 350 },
    "contributing_countries": ["Various"],
    "annual_budget_usd_millions": 40,
    "mandate_summary": "Ensure conditions for a peaceful and normal life.",
    "challenges": ["North Kosovo tensions", "Serbia-Kosovo dialog"],
    "effectiveness_rating": 7
  },
  {
    "mission_name": "MINUSMA",
    "country": "Mali (Ending)",
    "mandate_start": "2013",
    "personnel": { "troops": 0, "police": 0, "civilian": 100 },
    "contributing_countries": ["Withdrawing"],
    "annual_budget_usd_millions": 1200,
    "mandate_summary": "Support political process and security (Liquidation).",
    "challenges": ["Hasty withdrawal", "Asset handover", "Insurgency surge"],
    "effectiveness_rating": 3
  }
];

export default function PeacekeepingPage() {
  const topContributor = "IND"; // Simulating finding the top one
  const totalPersonnel = missionsData.reduce((sum, m) => sum + m.personnel.troops + m.personnel.police + m.personnel.civilian, 0);

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="border-b border-[#4b92db]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic">
              UN Peacekeeping <span className="text-[#4b92db]">Operations</span>
            </h1>
            <p className="text-[#4b92db]/60 text-sm mt-2">
              GLOBAL STABILITY DASHBOARD // BLUE HELMET FORCE POSTURE
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Contributor Highlight</div>
            <div className="text-[#4b92db] text-xs font-bold font-mono">TOP CONTRIBUTOR: {topContributor} (3 MISSIONS)</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-[#4b92db]/20 bg-[#111]">
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40 uppercase">Total Missions</span>
            <span className="text-xl font-bold text-white">{missionsData.length}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40 uppercase">Global Deployment</span>
            <span className="text-xl font-bold text-white">{totalPersonnel.toLocaleString()}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40 uppercase">Active Countries</span>
            <span className="text-xl font-bold text-white">10</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-white/40 uppercase">Status</span>
            <span className="text-xl font-bold text-[#00ff41]">ACTIVE</span>
          </div>
        </div>

        <PeacekeepingDashboard missions={missionsData} />

        <div className="p-4 border border-[#4b92db]/20 bg-[#111] text-xs text-white/60 leading-relaxed">
          <h4 className="text-white font-bold uppercase mb-2">Technical Note on Mandates</h4>
          <p>
            Missions are governed by Chapter VI and Chapter VII of the UN Charter. Effectiveness ratings are qualitative assessments based on mandate fulfillment, casualty avoidance, and political stability progress over a 12-month period.
          </p>
        </div>
      </div>
    </div>
  );
}
