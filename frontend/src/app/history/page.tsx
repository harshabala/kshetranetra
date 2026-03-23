'use client';

import React from 'react';
import ConflictTimeline, { HistoricalConflict } from '@/components/ConflictTimeline';

const HISTORICAL_DATA: HistoricalConflict[] = [
  {
    "id": "c-1967-sdx",
    "name": "Six-Day War",
    "year_start": 1967,
    "year_end": 1967,
    "parties": [
      { "name": "Israel", "role": "aggressor" },
      { "name": "Egypt", "role": "defender" },
      { "name": "Syria", "role": "coalition" },
      { "name": "Jordan", "role": "coalition" }
    ],
    "theater": "Middle East",
    "terrain": "Desert / Mixed",
    "outcome": "Decisive Israeli Victory",
    "duration_days": 6,
    "casualties": { "side_a": 983, "side_b": 21000, "civilian": 0 },
    "key_lessons": [
      "Absolute value of air supremacy achieved via first strike",
      "Mobility and maneuver warfare superior to static lines in desert terrain"
    ],
    "turning_points": [
      {
        "event": "Operation Focus",
        "date": "1967-06-05",
        "significance": "Preemptive Israeli airstrikes destroyed Egyptian Air Force on the ground."
      }
    ],
    "weapons_systems_decisive": ["Mirage III fighters", "Centurion Tanks"],
    "strategic_mistakes": [
      "Arab forces lacked unified command and communications",
      "Egyptian aircraft parked in the open without hardened shelters"
    ],
    "parallels_to_current": [
      "Importance of multi-domain rapid dominance",
      "Danger of unhardened airbase vulnerabilities"
    ]
  },
  {
    "id": "c-1982-flk",
    "name": "Falklands War",
    "year_start": 1982,
    "year_end": 1982,
    "parties": [
      { "name": "Argentina", "role": "aggressor" },
      { "name": "UK", "role": "defender" }
    ],
    "theater": "South Atlantic",
    "terrain": "Island / Coastal / Mountain",
    "outcome": "British Victory",
    "duration_days": 74,
    "casualties": { "side_a": 649, "side_b": 255, "civilian": 3 },
    "key_lessons": [
      "Lethality of anti-ship missiles (Exocet)",
      "Logistical challenges of expeditionary warfare at extreme ranges"
    ],
    "turning_points": [
      {
        "event": "Sinking of HMS Sheffield",
        "date": "1982-05-04",
        "significance": "Proved the devastating efficacy of sea-skimming anti-ship missiles."
      }
    ],
    "weapons_systems_decisive": ["Exocet Missiles", "Harrier Jump Jets", "Nuclear Submarines"],
    "strategic_mistakes": [
      "Argentina assumed UK would not fight for distant islands",
      "Argentine conscript forces matched against professional infantry"
    ],
    "parallels_to_current": [
      "Anti-Access/Area Denial (A2/AD) challenges in littoral zones",
      "Carrier strike group vulnerabilities"
    ]
  },
  {
    "id": "c-1991-gfw",
    "name": "Gulf War",
    "year_start": 1991,
    "year_end": 1991,
    "parties": [
      { "name": "Iraq", "role": "aggressor" },
      { "name": "USA", "role": "coalition" },
      { "name": "Coalition", "role": "coalition" }
    ],
    "theater": "Middle East",
    "terrain": "Desert",
    "outcome": "Decisive Coalition Victory",
    "duration_days": 43,
    "casualties": { "side_a": 35000, "side_b": 292, "civilian": 3600 },
    "key_lessons": [
      "Superiority of precision-guided munitions and stealth",
      "Importance of suppressing enemy air defenses (SEAD)",
      "Information dominance and night-fighting capability"
    ],
    "turning_points": [
      {
        "event": "Initial Air Campaign",
        "date": "1991-01-17",
        "significance": "Systematic dismantling of Iraqi C2, radar, and air defenses."
      }
    ],
    "weapons_systems_decisive": ["F-117 Nighthawk", "Tomahawk Missiles", "M1A1 Abrams", "GPS"],
    "strategic_mistakes": [
      "Iraq relied on static defensive lines",
      "Failure to intercept coalition buildup"
    ],
    "parallels_to_current": [
      "Model for peer-on-peer conventional conflict",
      "Devastating effect of severed C2 nodes"
    ]
  },
  {
    "id": "c-1999-kso",
    "name": "Kosovo War",
    "year_start": 1999,
    "year_end": 1999,
    "parties": [
      { "name": "Yugoslavia", "role": "aggressor" },
      { "name": "NATO", "role": "coalition" },
      { "name": "KLA", "role": "defender" }
    ],
    "theater": "Balkans",
    "terrain": "Mountain / Urban",
    "outcome": "NATO / KLA Victory",
    "duration_days": 78,
    "casualties": { "side_a": 1000, "side_b": 2, "civilian": 8000 },
    "key_lessons": [
      "Airpower alone can force political capitulation",
      "Stealth aircraft are not invincible (F-117 shootdown)",
      "Difficulty of targeting dispersed/camouflaged forces"
    ],
    "turning_points": [
      {
        "event": "F-117 Shootdown",
        "date": "1999-03-27",
        "significance": "First combat loss of a stealth aircraft."
      }
    ],
    "weapons_systems_decisive": ["B-2 Spirit", "JDAM precision bombs"],
    "strategic_mistakes": [
      "NATO initially restricted target lists",
      "Serbian forces underestimated NATO resolve"
    ],
    "parallels_to_current": [
      "Limits of airpower against deeply entrenched forces",
      "Weaponization of refugee flows"
    ]
  },
  {
    "id": "c-1999-kgl",
    "name": "Kargil War",
    "year_start": 1999,
    "year_end": 1999,
    "parties": [
      { "name": "Pakistan", "role": "aggressor" },
      { "name": "India", "role": "defender" }
    ],
    "theater": "South Asia",
    "terrain": "High Altitude Mountain",
    "outcome": "Indian Victory",
    "duration_days": 74,
    "casualties": { "side_a": 700, "side_b": 527, "civilian": 0 },
    "key_lessons": [
      "Extreme difficulty of dislodging entrenched infantry from high-altitude peaks",
      "Requirement for precision air support in high altitudes",
      "Nuclear deterrence keeping conflicts localized"
    ],
    "turning_points": [
      {
        "event": "Capture of Tiger Hill",
        "date": "1999-07-04",
        "significance": "Major operational and psychological victory for Indian forces."
      }
    ],
    "weapons_systems_decisive": ["Bofors Howitzers", "Mirage 2000"],
    "strategic_mistakes": [
      "Pakistan miscalculated international response",
      "India failed to detect large-scale winter infiltration"
    ],
    "parallels_to_current": [
      "High-altitude warfare logistics",
      "Escalation management between nuclear states"
    ]
  },
  {
    "id": "c-2003-irq",
    "name": "Iraq War (Invasion)",
    "year_start": 2003,
    "year_end": 2003,
    "parties": [
      { "name": "USA", "role": "aggressor" },
      { "name": "Iraq", "role": "defender" }
    ],
    "theater": "Middle East",
    "terrain": "Desert / Urban",
    "outcome": "Coalition Victory",
    "duration_days": 42,
    "casualties": { "side_a": 139, "side_b": 30000, "civilian": 7300 },
    "key_lessons": [
      "Shock and awe can collapse conventional forces rapidly",
      "Failure in post-conflict stability planning"
    ],
    "turning_points": [
      {
        "event": "Thunder Runs into Baghdad",
        "date": "2003-04-05",
        "significance": "Bold armor thrusts into the capital collapsed regime cohesion."
      }
    ],
    "weapons_systems_decisive": ["M1A2 Abrams", "MQ-1 Predator"],
    "strategic_mistakes": [
      "Disbanding Iraqi Army fueled insurgency",
      "Failure to secure mass ordnance depots"
    ],
    "parallels_to_current": [
      "Danger of winning war but losing peace",
      "Fusion of conventional and irregular warfare"
    ]
  },
  {
    "id": "c-2008-geo",
    "name": "Russo-Georgian War",
    "year_start": 2008,
    "year_end": 2008,
    "parties": [
      { "name": "Georgia", "role": "aggressor" },
      { "name": "Russia", "role": "defender" }
    ],
    "theater": "Caucasus",
    "terrain": "Mountain",
    "outcome": "Russian Victory",
    "duration_days": 12,
    "casualties": { "side_a": 397, "side_b": 67, "civilian": 228 },
    "key_lessons": [
      "Cyber attacks integrated with kinetic operations",
      "Power of rapid deployment vs slow international response"
    ],
    "turning_points": [
      {
        "event": "Roki Tunnel Thrust",
        "date": "2008-08-08",
        "significance": "Massive conventional response swept Georgian forces out."
      }
    ],
    "weapons_systems_decisive": ["Su-25 Attack Aircraft", "BM-21 Grad"],
    "strategic_mistakes": [
      "Georgia miscalculated Western willingness to intervene",
      "Russian Air Force suffered friendly fire"
    ],
    "parallels_to_current": [
      "Prototype for Russian hybrid warfare",
      "First synchronized cyber-kinetic attack"
    ]
  },
  {
    "id": "c-2011-lby",
    "name": "Libyan Civil War",
    "year_start": 2011,
    "year_end": 2011,
    "parties": [
      { "name": "NATO", "role": "coalition" },
      { "name": "Rebels", "role": "defender" },
      { "name": "Libya", "role": "aggressor" }
    ],
    "theater": "North Africa",
    "terrain": "Desert / Coastal",
    "outcome": "Regime Overthrow",
    "duration_days": 235,
    "casualties": { "side_a": 0, "side_b": 4000, "civilian": 2100 },
    "key_lessons": [
      "Precision air support paired with irregular ground forces",
      "Regime change without stabilization creates power vacuums"
    ],
    "turning_points": [
      {
        "event": "Fall of Tripoli",
        "date": "2011-08-20",
        "significance": "Rebel forces, backed by NATO air cover, breached the capital."
      }
    ],
    "weapons_systems_decisive": ["Eurofighter Typhoon", "Rafale", "Tomahawk"],
    "strategic_mistakes": [
      "Complete lack of post-Gaddafi stabilization planning",
      "Failure to secure MANPADS stockpiles"
    ],
    "parallels_to_current": [
      "Risks of 'leading from behind'",
      "Proliferation of advanced weapons to non-state actors"
    ]
  },
  {
    "id": "c-2014-crm",
    "name": "Annexation of Crimea",
    "year_start": 2014,
    "year_end": 2014,
    "parties": [
      { "name": "Russia", "role": "aggressor" },
      { "name": "Ukraine", "role": "defender" }
    ],
    "theater": "Eastern Europe",
    "terrain": "Coastal / Urban",
    "outcome": "Russian Victory",
    "duration_days": 35,
    "casualties": { "side_a": 3, "side_b": 2, "civilian": 0 },
    "key_lessons": [
      "Masterclass in 'Little Green Men' and hybrid warfare",
      "Information dominance and EW to cripple C2 without kinetic engagement"
    ],
    "turning_points": [
      {
        "event": "Seizure of Crimea Parliament",
        "date": "2014-02-27",
        "significance": "Special forces secured political nodes, paralyzing response."
      }
    ],
    "weapons_systems_decisive": ["Spetsnaz", "EW Systems", "Info Ops"],
    "strategic_mistakes": [
      "Ukraine's chain of command was paralyzed",
      "West reacted slowly to ambiguity"
    ],
    "parallels_to_current": [
      "Sub-threshold warfare designed to bypass Article 5 triggers",
      "Weaponization of ethnic populations"
    ]
  },
  {
    "id": "c-2020-ngk",
    "name": "Nagorno-Karabakh War",
    "year_start": 2020,
    "year_end": 2020,
    "parties": [
      { "name": "Azerbaijan", "role": "aggressor" },
      { "name": "Armenia", "role": "defender" }
    ],
    "theater": "Caucasus",
    "terrain": "Mountain",
    "outcome": "Azerbaijani Victory",
    "duration_days": 44,
    "casualties": { "side_a": 2906, "side_b": 3825, "civilian": 146 },
    "key_lessons": [
      "Impact of loitering munitions and UCAVs on traditional armor",
      "Importance of multi-domain sensor-to-shooter kill chains"
    ],
    "turning_points": [
      {
        "event": "Capture of Shusha",
        "date": "2020-11-08",
        "significance": "Azerbaijani special forces took the strategic mountain city."
      }
    ],
    "weapons_systems_decisive": ["Bayraktar TB2 Drones", "Harop Loitering Munitions"],
    "strategic_mistakes": [
      "Armenia prepared for a 1990s-style trench war",
      "Failure to disperse and camouflage armor"
    ],
    "parallels_to_current": [
      "First truly drone-dominated conventional conflict",
      "Vulnerability of legacy Soviet armor"
    ]
  },
  {
    "id": "c-2022-ukr",
    "name": "Russo-Ukrainian War",
    "year_start": 2022,
    "year_end": 2024,
    "parties": [
      { "name": "Russia", "role": "aggressor" },
      { "name": "Ukraine", "role": "defender" },
      { "name": "West", "role": "coalition" }
    ],
    "theater": "Eastern Europe",
    "terrain": "Mixed / Plains / Urban",
    "outcome": "Ongoing",
    "duration_days": 1000,
    "casualties": { "side_a": 350000, "side_b": 200000, "civilian": 10000 },
    "key_lessons": [
      "Democratization of ISR via commercial space/drones",
      "Return of industrial-scale artillery attrition",
      "Vulnerability of massed armor without air supremacy"
    ],
    "turning_points": [
      {
        "event": "Defense of Hostomel",
        "date": "2022-02-24",
        "significance": "Prevented Russian airbridge, derailing decapitation strike."
      }
    ],
    "weapons_systems_decisive": ["HIMARS", "FPV Drones", "Starlink", "Shahed-136"],
    "strategic_mistakes": [
      "Russia attempted invasion with insufficient force density",
      "Total Russian logistical failure early on"
    ],
    "parallels_to_current": [
      "Defining conflict of modern transparent battlefield",
      "Fusion of trench warfare with 21st century drone/AI"
    ]
  },
  {
    "id": "c-2023-gza",
    "name": "Israel-Gaza Conflict",
    "year_start": 2023,
    "year_end": 2024,
    "parties": [
      { "name": "Hamas", "role": "aggressor" },
      { "name": "Israel", "role": "defender" }
    ],
    "theater": "Middle East",
    "terrain": "Urban / Subterranean",
    "outcome": "Ongoing",
    "duration_days": 200,
    "casualties": { "side_a": 13000, "side_b": 1500, "civilian": 30000 },
    "key_lessons": [
      "Over-reliance on high-tech border sensors creates failures",
      "Extreme complexity of subterranean networks",
      "Information warfare as primary line of effort"
    ],
    "turning_points": [
      {
        "event": "October 7 Attacks",
        "date": "2023-10-07",
        "significance": "Sub-threshold drone strikes deactivated automated defenses."
      }
    ],
    "weapons_systems_decisive": ["Trophy APS", "Bunker-buster Munitions"],
    "strategic_mistakes": [
      "Israeli intelligence failure discarding tactical warnings",
      "Hamas miscalculating kinetic response"
    ],
    "parallels_to_current": [
      "Stress test for AI targeting in dense urban environments",
      "Subterranean warfare negating air-superiority"
    ]
  }
];

export default function HistoryPage() {
  const totalConflicts = HISTORICAL_DATA.length;
  const totalCasualties = HISTORICAL_DATA.reduce((acc, curr) => acc + curr.casualties.side_a + curr.casualties.side_b + curr.casualties.civilian, 0);
  
  const lessonThemes: Record<string, number> = {};
  HISTORICAL_DATA.forEach(c => {
    c.key_lessons.forEach(l => {
      const words = l.toLowerCase().split(' ');
      if (words.includes('air') || words.includes('airpower')) lessonThemes['Air Dominance'] = (lessonThemes['Air Dominance'] || 0) + 1;
      if (words.includes('precision') || words.includes('guided')) lessonThemes['Precision Strike'] = (lessonThemes['Precision Strike'] || 0) + 1;
      if (words.includes('drone') || words.includes('ucav') || words.includes('munitions')) lessonThemes['Unmanned Systems'] = (lessonThemes['Unmanned Systems'] || 0) + 1;
      if (words.includes('instability') || words.includes('peace') || words.includes('stabilization')) lessonThemes['Stability Ops'] = (lessonThemes['Stability Ops'] || 0) + 1;
      if (words.includes('cyber') || words.includes('electronic') || words.includes('ew')) lessonThemes['Hybrid/Signal War'] = (lessonThemes['Hybrid/Signal War'] || 0) + 1;
    });
  });

  const sortedThemes = Object.entries(lessonThemes).sort((a, b) => b[1] - a[1]);

  return (
    <main className="flex flex-col min-h-screen bg-slate-950 text-slate-300 font-mono p-4 sm:p-8">
      <div className="max-w-[1400px] mx-auto w-full flex flex-col gap-8">
        
        <header className="flex flex-col gap-2 border-b border-slate-800 pb-6 relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-900/10 blur-3xl rounded-full pointer-events-none"></div>
          <h1 className="text-3xl font-black tracking-tight text-slate-100 flex items-center gap-3 lowercase">
            <span className="w-3 h-8 bg-blue-500 inline-block"></span>
            HISTORICAL PRECEDENTS
          </h1>
          <p className="text-sm text-slate-400 tracking-wide max-w-2xl">
            Retrospective analysis of modern conflicts from 1967 to present. Cataloging decisive weapons systems, strategic failures, and doctrinal evolutions to inform current simulation modeling.
          </p>
        </header>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-5 flex flex-col gap-1 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/5 rotate-45 translate-x-8 -translate-y-8 border-l border-b border-blue-500/20"></div>
             <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Analytic Scope</span>
             <span className="text-3xl font-black text-blue-400">{totalConflicts} MAJOR CONFLICTS</span>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-5 flex flex-col gap-1 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rotate-45 translate-x-8 -translate-y-8 border-l border-b border-red-500/20"></div>
             <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Casualties (Aggregated)</span>
             <span className="text-3xl font-black text-red-500">{new Intl.NumberFormat('en-US', { notation: 'compact' }).format(totalCasualties)}+</span>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-5 flex flex-col gap-1 relative overflow-hidden">
             <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/5 rotate-45 translate-x-8 -translate-y-8 border-l border-b border-amber-500/20"></div>
             <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Dominant Doctrine Themes</span>
             <div className="flex gap-2 text-[10px] text-slate-300 mt-2 flex-wrap">
               {sortedThemes.map(([theme, count]) => (
                  <span key={theme} className="bg-slate-800/80 border border-slate-700 px-2 py-0.5 flex items-center gap-1 rounded-sm">
                    {theme} <span className="text-amber-500 font-bold">{count}</span>
                  </span>
               ))}
             </div>
          </div>
        </div>

        <section className="flex-1 w-full pb-20">
          <ConflictTimeline conflicts={HISTORICAL_DATA} />
        </section>

      </div>
    </main>
  );
}
