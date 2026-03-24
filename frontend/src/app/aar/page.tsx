'use client'

import React, { useState } from 'react';
import { AfterActionReport } from '@/components/AfterActionReport';

const REPORTS = [
  {
    scenario_name: "Operation Desert Storm — 1991",
    duration_turns: 42,
    outcome: "DECISIVE VICTORY",
    winner: "US-led Coalition",
    forces_committed: {
      side_a: { personnel: 956600, tanks: 3360, aircraft: 2780, naval_vessels: 100 },
      side_b: { personnel: 650000, tanks: 4230, aircraft: 750, naval_vessels: 13 }
    },
    casualties: {
      side_a: { personnel: 292, tanks: 31, aircraft: 75, naval_vessels: 0 },
      side_b: { personnel: 25000, tanks: 3800, aircraft: 240, naval_vessels: 13 }
    },
    key_events: [
      { turn: 1, description: "Coalition air campaign commences with cruise missile strikes on Baghdad", impact: "Iraqi air defense network disrupted within 24 hours" },
      { turn: 5, description: "F-117 stealth strikes eliminate Iraqi C2 nodes", impact: "Iraqi military command and control effectively severed" },
      { turn: 15, description: "Air superiority achieved — Iraqi air force flees to Iran", impact: "Coalition gains total air dominance for ground offensive" },
      { turn: 20, description: "Battle of Khafji — Iraqi offensive into Saudi Arabia repelled", impact: "Demonstrates Iraqi inability to conduct offensive operations" },
      { turn: 30, description: "'Left Hook' — VII Corps sweeps through Iraqi desert flank", impact: "Republican Guard divisions encircled and destroyed" },
      { turn: 38, description: "Liberation of Kuwait City", impact: "Primary war objective achieved" },
      { turn: 42, description: "Ceasefire declared after 100-hour ground campaign", impact: "War ends with comprehensive Iraqi military defeat" }
    ],
    lessons_learned: [
      "Air superiority is prerequisite for modern conventional victory — 38-day air campaign enabled 100-hour ground war",
      "Stealth technology provides decisive advantage in suppression of enemy air defenses (SEAD)",
      "GPS-guided precision munitions revolutionized ground attack effectiveness",
      "Coalition warfare requires extensive interoperability training and standardized communications",
      "Iraqi defensive positions without air cover are indefensible against modern combined arms",
      "Media management and information operations are critical components of modern warfare"
    ],
    strategic_assessment: "Operation Desert Storm demonstrated the overwhelming superiority of US-led combined arms warfare against a Soviet-model military. The 38-day air campaign systematically dismantled Iraqi air defenses, command infrastructure, and fielded forces before the 100-hour ground assault. Key innovations included stealth aircraft employment, GPS navigation for desert maneuver, and real-time satellite intelligence. The war validated AirLand Battle doctrine and reshaped military thinking globally, though the decision to halt short of Baghdad created conditions for future conflict.",
    maps_and_diagrams: ["left_hook_maneuver.svg", "air_campaign_phases.svg"]
  },
  {
    scenario_name: "Kargil War — 1999",
    duration_turns: 74,
    outcome: "VICTORY",
    winner: "India",
    forces_committed: {
      side_a: { personnel: 200000, tanks: 0, aircraft: 120, artillery_guns: 300 },
      side_b: { personnel: 5000, tanks: 0, aircraft: 0, artillery_guns: 100 }
    },
    casualties: {
      side_a: { personnel: 527, tanks: 0, aircraft: 2, artillery_guns: 0 },
      side_b: { personnel: 2700, tanks: 0, aircraft: 1, artillery_guns: 40 }
    },
    key_events: [
      { turn: 1, description: "Pakistani soldiers and militants occupy posts on Indian side of LOC in Kargil sector", impact: "India caught off guard — infiltration goes undetected for weeks" },
      { turn: 10, description: "Indian Army launches Operation Vijay to recapture peaks", impact: "Massive mobilization of troops and artillery to Kargil sector" },
      { turn: 25, description: "IAF conducts airstrikes using MiG-21, MiG-27, and Mirage 2000", impact: "First air offensive in Kashmir since 1971 — Mirage 2000 with LGBs prove decisive" },
      { turn: 40, description: "Battle of Tololing — Indian forces recapture strategic peak", impact: "Turning point — demonstrates India can retake fortified positions at extreme altitude" },
      { turn: 55, description: "Tiger Hill recaptured in dramatic night assault", impact: "Symbolic and strategic victory — Pakistani position becomes untenable" },
      { turn: 65, description: "International pressure mounts on Pakistan — Clinton demands withdrawal", impact: "Pakistan diplomatically isolated — forced to order withdrawal" },
      { turn: 74, description: "Last Pakistani positions vacated — Indian flag raised on all peaks", impact: "War ends with complete Indian victory and Pakistani humiliation" }
    ],
    lessons_learned: [
      "Intelligence failures allowed enemy infiltration — border surveillance must be continuous",
      "High-altitude warfare requires specialized training, equipment, and acclimatization",
      "Precision-guided munitions (Mirage 2000 + LGBs) are force multipliers in mountain warfare",
      "Artillery dominance (Bofors 155mm) can compensate for positional disadvantage",
      "Diplomatic isolation of adversary is as important as military victory",
      "Nuclear deterrence prevents horizontal escalation but not limited conventional war"
    ],
    strategic_assessment: "The Kargil War demonstrated that nuclear-armed states can still fight limited conventional wars below the nuclear threshold. India's decision to not cross the LOC maintained diplomatic high ground while Pakistani infiltration unified international opinion against Islamabad. The war validated India's artillery superiority (Bofors guns proved decisive) and demonstrated the emerging importance of precision airpower in mountain warfare. Key failure was Indian intelligence not detecting infiltration, leading to doctrinal reform and establishment of the Defence Intelligence Agency.",
    maps_and_diagrams: ["kargil_positions.svg", "tiger_hill_assault.svg"]
  },
  {
    scenario_name: "Russia-Georgia War — 2008",
    duration_turns: 5,
    outcome: "DECISIVE VICTORY",
    winner: "Russia",
    forces_committed: {
      side_a: { personnel: 70000, tanks: 1200, aircraft: 200, naval_vessels: 20 },
      side_b: { personnel: 37000, tanks: 230, aircraft: 12, naval_vessels: 28 }
    },
    casualties: {
      side_a: { personnel: 67, tanks: 20, aircraft: 4, naval_vessels: 0 },
      side_b: { personnel: 412, tanks: 65, aircraft: 4, naval_vessels: 7 }
    },
    key_events: [
      { turn: 1, description: "Georgia launches offensive to retake South Ossetia — shells Tskhinvali", impact: "Russian peacekeepers caught in bombardment — provides casus belli for intervention" },
      { turn: 2, description: "Russia invades through Roki Tunnel with 58th Army", impact: "Russian mechanized forces rapidly overwhelm Georgian positions" },
      { turn: 3, description: "Russian Black Sea Fleet engages Georgian Navy — amphibious landing in Abkhazia", impact: "Georgian naval capability destroyed — two-front war opens" },
      { turn: 4, description: "Russian air attacks on Georgian military infrastructure", impact: "Georgia loses air defense and military infrastructure — Tu-22M3 bombers employed" },
      { turn: 5, description: "Ceasefire brokered by France — Russian forces halt near Gori", impact: "War ends with Russian strategic victory — South Ossetia and Abkhazia de facto independent" }
    ],
    lessons_learned: [
      "Small nations cannot challenge major powers in conventional warfare without allied support",
      "Russian military demonstrated rapid mobilization capability despite known deficiencies",
      "Information warfare and cyber attacks preceded and accompanied kinetic operations",
      "US/NATO security reassurances without treaty obligations proved worthless",
      "Russian military reform (New Look) initiated directly from lessons learned",
      "Tunnel/chokepoint geography (Roki Tunnel) can be exploited for force projection"
    ],
    strategic_assessment: "The 5-day war demonstrated Russia's willingness to use conventional military force against a US-aligned neighbor and exposed NATO's inability to respond. Despite Russian military performing below expectations (fratricide, poor coordination), overwhelming force ratios ensured victory. The war triggered Russia's comprehensive military modernization (New Look reforms) that shaped the force used in Ukraine 2022. For Georgia, it permanently froze NATO membership aspirations and established Russian-controlled buffer states on its borders.",
    maps_and_diagrams: ["south_ossetia_advance.svg", "gori_occupation.svg"]
  },
  {
    scenario_name: "Second Nagorno-Karabakh War — 2020",
    duration_turns: 44,
    outcome: "DECISIVE VICTORY",
    winner: "Azerbaijan",
    forces_committed: {
      side_a: { personnel: 85000, tanks: 400, aircraft: 40, drones: 200 },
      side_b: { personnel: 45000, tanks: 350, aircraft: 15, drones: 0 }
    },
    casualties: {
      side_a: { personnel: 2906, tanks: 50, aircraft: 3, drones: 55 },
      side_b: { personnel: 3825, tanks: 280, aircraft: 4, drones: 0 }
    },
    key_events: [
      { turn: 1, description: "Azerbaijan launches combined arms offensive along entire Line of Contact", impact: "Drone warfare immediately establishes pattern — TB2 and IAI Harop devastate Armenian armor" },
      { turn: 10, description: "Bayraktar TB2 drones destroy Armenian S-300 air defense system", impact: "Loss of strategic air defense leaves Armenian forces exposed to continuous drone strikes" },
      { turn: 20, description: "Azerbaijan forces breach Armenian defensive lines in southern sector", impact: "Flanking movement threatens Armenian supply lines and communications" },
      { turn: 30, description: "Fall of Fuzuli and Jabrayil — key towns recaptured by Azerbaijan", impact: "Armenian defensive perimeter collapses in southern Karabakh" },
      { turn: 38, description: "Azerbaijan captures Shusha — strategic hilltop city overlooking Stepanakert", impact: "Fall of Shusha makes Armenian position militarily untenable" },
      { turn: 44, description: "Russia-brokered ceasefire — 2,000 Russian peacekeepers deploy", impact: "Armenia cedes 7 districts — Azerbaijan achieves war aims through military victory" }
    ],
    lessons_learned: [
      "Armed drones (TB2) are game-changers against legacy air defense and armor without active protection",
      "Loitering munitions (Harop, Orbiter) enable precision strike capability at fraction of crewed aircraft cost",
      "Traditional Armenian defensive positions (trenches, bunkers) are vulnerable to top-attack munitions",
      "Electronic warfare and counter-drone capabilities are now essential for survival",
      "Information warfare through social media shapes domestic and international perception in real-time",
      "Israeli-Turkish military technology partnership provided Azerbaijan decisive qualitative edge"
    ],
    strategic_assessment: "The 44-Day War revolutionized military thinking by demonstrating the decisive impact of drone warfare at scale. Azerbaijan's combination of Turkish Bayraktar TB2 UAVs and Israeli loitering munitions systematically destroyed Armenian armor, artillery, and air defenses with minimal Azerbaijani casualties. The war proved that relatively inexpensive drone systems can neutralize expensive Soviet-era platforms, forcing global militaries to invest in counter-UAS capabilities. Russia's role as eventual peacekeeper highlighted its declining influence in the South Caucasus and Turkey's rising regional power projection.",
    maps_and_diagrams: ["karabakh_advance.svg", "shusha_battle.svg"]
  }
];

export default function AARPage() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-[#050508] p-8 font-mono">
      <div className="border-b border-slate-800 pb-6 mb-6">
        <div className="text-green-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Intelligence Library</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">After-Action Reports</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Comprehensive post-conflict analysis from major modern military operations.</p>
      </div>

      {selectedIdx === null ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REPORTS.map((r, i) => {
            const totalCasA = Object.values(r.casualties.side_a).reduce((a: number, b: any) => a + b, 0);
            const totalCasB = Object.values(r.casualties.side_b).reduce((a: number, b: any) => a + b, 0);
            return (
              <button key={i} onClick={() => setSelectedIdx(i)}
                className="text-left p-5 bg-[#0A0A0F] border border-slate-800 rounded-lg hover:border-slate-600 transition-all group">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-black text-white group-hover:text-cyan-400 transition-colors">{r.scenario_name}</h3>
                  <span className={`text-[7px] font-black uppercase px-2 py-0.5 rounded border ${
                    r.outcome.includes('DECISIVE') ? 'text-green-400 border-green-800 bg-green-950/30' :
                    r.outcome === 'STALEMATE' ? 'text-yellow-400 border-yellow-800 bg-yellow-950/30' :
                    'text-green-400 border-green-800 bg-green-950/30'
                  }`}>{r.outcome}</span>
                </div>
                <div className="flex gap-4 text-[8px] text-slate-500 mb-2">
                  <span>Duration: <b className="text-white">{r.duration_turns} turns</b></span>
                  <span>Victor: <b className="text-white">{r.winner}</b></span>
                </div>
                <div className="flex gap-6 text-[8px]">
                  <span className="text-blue-400">Blue Casualties: <b>{totalCasA.toLocaleString()}</b></span>
                  <span className="text-red-400">Red Casualties: <b>{totalCasB.toLocaleString()}</b></span>
                </div>
                <p className="text-[8px] text-slate-600 mt-2 line-clamp-2">{r.strategic_assessment}</p>
              </button>
            );
          })}
        </div>
      ) : (
        <div>
          <button onClick={() => setSelectedIdx(null)}
            className="mb-4 px-4 py-2 text-[9px] font-black uppercase border border-slate-700 text-slate-400 rounded hover:text-white">
            ← Back to Library
          </button>
          <AfterActionReport report={REPORTS[selectedIdx]} />
        </div>
      )}
    </div>
  );
}
