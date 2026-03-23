'use client';

import React from 'react';
import SanctionsTracker, { SanctionRegime } from '@/components/SanctionsTracker';

const SANCTIONS_DATA: SanctionRegime[] = [
  {
    "target_country": "RUS",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "comprehensive",
        "sectors_affected": ["Energy", "Finance", "Defense", "Technology"],
        "key_measures": ["SWIFT ban", "Central Bank asset freeze", "Export controls"],
        "date_imposed": "2022-02-24"
      },
      {
        "name": "EU",
        "type": "comprehensive",
        "sectors_affected": ["Energy", "Finance", "Aviation", "Media"],
        "key_measures": ["Oil embargo", "Airspace closure", "Oligarch asset freezes"],
        "date_imposed": "2022-02-25"
      },
      {
        "name": "UK",
        "type": "comprehensive",
        "sectors_affected": ["Finance", "Defense", "Energy"],
        "key_measures": ["Bank asset freezes", "Defense export bans"],
        "date_imposed": "2022-02-24"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -2.1,
      "trade_reduction_percent": -15.5,
      "defense_procurement_impact": "Severe bottleneck in microelectronics and optics."
    },
    "evasion_methods": [
      "Ghost fleet for oil transport",
      "Transshipment via third-party countries",
      "Cryptocurrency settlements"
    ],
    "enforcement_gaps": [
      "Inconsistent enforcement by non-aligned states",
      "Opaque corporate structures masking ownership"
    ]
  },
  {
    "target_country": "IRN",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "comprehensive",
        "sectors_affected": ["Energy", "Finance", "Shipping", "Metals"],
        "key_measures": ["Secondary sanctions on oil buyers", "Central Bank sanctions"],
        "date_imposed": "2018-11-05"
      },
      {
        "name": "EU",
        "type": "targeted",
        "sectors_affected": ["Defense", "Technology", "Aviation"],
        "key_measures": ["Drone manufacturing sanctions", "Asset freezes"],
        "date_imposed": "2022-10-20"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -4.5,
      "trade_reduction_percent": -40.0,
      "defense_procurement_impact": "High reliance on domestic production and illicit networks."
    },
    "evasion_methods": [
      "Ship-to-ship oil transfers",
      "Barter trade systems",
      "Front companies in regional hubs"
    ],
    "enforcement_gaps": [
      "Limited cooperation from major Asian oil buyers",
      "Complex network of regional proxy institutions"
    ]
  },
  {
    "target_country": "PRK",
    "imposing_bodies": [
      {
        "name": "UN",
        "type": "comprehensive",
        "sectors_affected": ["Finance", "Trade", "Labor", "Arms"],
        "key_measures": ["Ban on coal exports", "Cap on oil imports"],
        "date_imposed": "2017-12-22"
      },
      {
        "name": "US",
        "type": "comprehensive",
        "sectors_affected": ["Finance", "Trade"],
        "key_measures": ["Secondary sanctions on foreign banks"],
        "date_imposed": "2016-02-18"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -10.0,
      "trade_reduction_percent": -85.0,
      "defense_procurement_impact": "Extreme constraint. Relies on smuggling and cyber theft."
    },
    "evasion_methods": [
      "Cyber hacking and cryptocurrency theft",
      "Smuggling via maritime routes",
      "Diplomatic channels for illicit trade"
    ],
    "enforcement_gaps": [
      "Lack of enforcement by key neighboring states",
      "Sophisticated cyber evasion tactics"
    ]
  },
  {
    "target_country": "SYR",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "comprehensive",
        "sectors_affected": ["Energy", "Finance", "Construction"],
        "key_measures": ["Caesar Act secondary sanctions", "Central Bank sanctions"],
        "date_imposed": "2020-06-17"
      },
      {
        "name": "EU",
        "type": "comprehensive",
        "sectors_affected": ["Energy", "Finance", "Trade"],
        "key_measures": ["Oil embargo", "Asset freezes"],
        "date_imposed": "2011-05-09"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -60.0,
      "trade_reduction_percent": -75.0,
      "defense_procurement_impact": "Heavily reliant on allied states for defense needs."
    },
    "evasion_methods": [
      "Captagon trafficking network",
      "Lebanese banking sector utilization",
      "Informal Hawala networks"
    ],
    "enforcement_gaps": [
      "Regional normalization efforts",
      "Difficulty in restricting illicit drug trade revenues"
    ]
  },
  {
    "target_country": "CHN (tech sector)",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Semiconductors", "AI", "Telecommunications", "Quantum"],
        "key_measures": ["Entity List additions", "Outbound investment screening"],
        "date_imposed": "2022-10-07"
      },
      {
        "name": "EU",
        "type": "sectoral",
        "sectors_affected": ["Telecommunications", "Critical Infrastructure"],
        "key_measures": ["5G vendor restrictions", "Foreign subsidy regulations"],
        "date_imposed": "2020-01-29"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -0.5,
      "trade_reduction_percent": -5.0,
      "defense_procurement_impact": "Slowing development of military AI requiring high-end chips."
    },
    "evasion_methods": [
      "Routing purchases via shell companies",
      "Accelerated domestic indigenization",
      "Poaching foreign talent"
    ],
    "enforcement_gaps": [
      "Complexity of tracking cloud compute access",
      "Differing allied frameworks on export controls"
    ]
  },
  {
    "target_country": "MMR",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "targeted",
        "sectors_affected": ["Defense", "Finance", "Mining"],
        "key_measures": ["Sanctions on state-owned banks", "Jet fuel sanctions"],
        "date_imposed": "2021-02-11"
      },
      {
        "name": "UK",
        "type": "targeted",
        "sectors_affected": ["Defense", "Aviation"],
        "key_measures": ["Arms embargo", "Aviation fuel restrictions"],
        "date_imposed": "2021-02-18"
      },
      {
        "name": "EU",
        "type": "targeted",
        "sectors_affected": ["Defense", "Timber", "Gems"],
        "key_measures": ["Asset freezes on junta members"],
        "date_imposed": "2021-03-22"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -18.0,
      "trade_reduction_percent": -25.0,
      "defense_procurement_impact": "Reduced access to Western components."
    },
    "evasion_methods": [
      "Using regional financial centers",
      "Reliance on non-sanctioning countries",
      "Smuggling of high-value resources"
    ],
    "enforcement_gaps": [
      "Lack of universal arms embargo",
      "Continued regional trade"
    ]
  },
  {
    "target_country": "VEN",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Energy", "Finance", "Gold"],
        "key_measures": ["PDVSA sanctions", "Central Bank sanctions"],
        "date_imposed": "2019-01-28"
      },
      {
        "name": "EU",
        "type": "targeted",
        "sectors_affected": ["Defense", "Government"],
        "key_measures": ["Arms embargo", "Travel bans"],
        "date_imposed": "2017-11-13"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -70.0,
      "trade_reduction_percent": -65.0,
      "defense_procurement_impact": "Severe degradation of hardware maintenance."
    },
    "evasion_methods": [
      "Dark fleet oil shipments",
      "Gold smuggling",
      "Oil-for-debt swaps"
    ],
    "enforcement_gaps": [
      "Intermittent sanctions relief",
      "Difficulty tracing gold supply chains"
    ]
  },
  {
    "target_country": "BLR",
    "imposing_bodies": [
      {
        "name": "EU",
        "type": "sectoral",
        "sectors_affected": ["Potash", "Finance", "Aviation"],
        "key_measures": ["Ban on potash imports", "Airspace ban"],
        "date_imposed": "2021-06-24"
      },
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Potash", "Defense", "Finance"],
        "key_measures": ["Sanctions on state-owned enterprises"],
        "date_imposed": "2021-08-09"
      },
      {
        "name": "UK",
        "type": "sectoral",
        "sectors_affected": ["Trade", "Aviation", "Finance"],
        "key_measures": ["Trade sanctions", "Aviation measures"],
        "date_imposed": "2021-08-09"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -4.7,
      "trade_reduction_percent": -20.0,
      "defense_procurement_impact": "Total alignment with Russian defense base masks impact."
    },
    "evasion_methods": [
      "Rerouting exports through Russian ports",
      "Establishing front companies",
      "Smuggling sanctioned goods"
    ],
    "enforcement_gaps": [
      "Incomplete alignment with RUS sanctions",
      "Border porosity for personal imports"
    ]
  }
];

export default function SanctionsPage() {
  const totalEntities = SANCTIONS_DATA.length;
  let mostSanctioned = SANCTIONS_DATA[0];
  let maxBodies = 0;
  
  const sectorCount: Record<string, number> = {};
  
  SANCTIONS_DATA.forEach(regime => {
    const bodyCount = regime.imposing_bodies.length;
    if (bodyCount > maxBodies) {
      maxBodies = bodyCount;
      mostSanctioned = regime;
    }
    
    regime.imposing_bodies.forEach(body => {
      body.sectors_affected.forEach(sector => {
         sectorCount[sector] = (sectorCount[sector] || 0) + 1;
      });
    });
  });

  const sortedSectors = Object.entries(sectorCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <main className="flex flex-col min-h-screen bg-slate-950 text-slate-300 font-mono p-4 sm:p-8">
      <div className="max-w-[1400px] mx-auto w-full flex flex-col gap-8">
        
        <header className="flex flex-col gap-2 border-b border-slate-800 pb-6 relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-900/10 blur-3xl rounded-full pointer-events-none"></div>
          <h1 className="text-3xl font-black tracking-tight text-slate-100 flex items-center gap-3">
            <span className="w-3 h-8 bg-cyan-500 inline-block"></span>
            SANCTIONS & ECONOMIC WARFARE
          </h1>
          <p className="text-sm text-slate-400 tracking-wide max-w-2xl">
            Real-time monitoring of global economic coercion, trade restrictions, and targeted entity tracking. Assesses immediate GDP impact and defense procurement degradation.
          </p>
        </header>

        {/* Global Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 flex flex-col gap-1">
             <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Regimes Monitored</span>
             <span className="text-2xl font-black text-cyan-400">{totalEntities}</span>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 flex flex-col gap-1">
             <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Most Sanctioned</span>
             <div className="flex items-center gap-2">
               <span className="text-2xl font-black text-red-400">{mostSanctioned.target_country}</span>
               <span className="text-xs text-slate-500">({maxBodies} imposing bodies)</span>
             </div>
          </div>
          <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-4 flex flex-col gap-1">
             <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Top Targeted Sectors</span>
             <div className="flex gap-2 text-xs text-slate-300 mt-1 flex-wrap">
               {sortedSectors.map(([sec, count]) => (
                  <span key={sec} className="bg-slate-800 border border-slate-700 px-2 flex items-center gap-1 rounded-sm">
                    {sec} <span className="text-slate-500">x{count}</span>
                  </span>
               ))}
             </div>
          </div>
        </div>

        <section className="flex-1 w-full relative z-10">
          <SanctionsTracker regimes={SANCTIONS_DATA} />
        </section>

      </div>
    </main>
  );
}
