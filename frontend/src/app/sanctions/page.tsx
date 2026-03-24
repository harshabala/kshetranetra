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
        "key_measures": ["Central Bank asset freeze", "SWIFT disconnection", "Oil price cap", "Export controls on semiconductors"],
        "date_imposed": "2022-02-24"
      },
      {
        "name": "EU",
        "type": "comprehensive",
        "sectors_affected": ["Energy", "Transport", "Finance", "Trade"],
        "key_measures": ["15th Sanctions Package", "Shadow fleet restrictions", "Import ban on Russian coal and seaborne oil"],
        "date_imposed": "2022-02-25"
      },
      {
        "name": "UK",
        "type": "comprehensive",
        "sectors_affected": ["Finance", "Energy", "Luxury Goods"],
        "key_measures": ["Sanctioning of 30+ tankers", "Asset freezes on major banks"],
        "date_imposed": "2022-02-24"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -4.5,
      "trade_reduction_percent": 35.0,
      "defense_procurement_impact": "Severe disruption to high-end electronics and precision components; shift to domestic substitutes and grey market imports."
    },
    "evasion_methods": [
      "Shadow fleet for oil exports",
      "Front companies in UAE and Turkey",
      "Parallel imports via Central Asia",
      "Cryptocurrency for cross-border settlements"
    ],
    "enforcement_gaps": [
      "Varying compliance in non-sanctioning countries (China, India)",
      "Technical complexity of tracking ship-to-ship transfers",
      "Rapid proliferation of micro-enterprises for tech resale"
    ]
  },
  {
    "target_country": "IRN",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "comprehensive",
        "sectors_affected": ["Petroleum", "Banking", "Shipping", "Defense"],
        "key_measures": ["Maximum Pressure Policy (reinstated 2025)", "IRGC designation", "Oil export secondary sanctions"],
        "date_imposed": "1979-11-14"
      },
      {
        "name": "UN",
        "type": "targeted",
        "sectors_affected": ["Nuclear", "Ballistic Missiles"],
        "key_measures": ["Resolution 2231 restrictions", "Arms embargo (partially expired but contested)"],
        "date_imposed": "2006-12-23"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -3.2,
      "trade_reduction_percent": 45.0,
      "defense_procurement_impact": "Long-term reliance on domestic reverse-engineering and illicit procurement networks for aerospace and missile tech."
    },
    "evasion_methods": [
      "Ghost fleets with disabled AIS",
      "Renaming and reflagging vessels",
      "Hawala banking networks",
      "TRON-based stablecoin rails for oil payments"
    ],
    "enforcement_gaps": [
      "Substantial 'teapot' refinery demand in China",
      "Opaque ownership structures in Hong Kong free zones",
      "Dual-use tech smuggling via regional hubs"
    ]
  },
  {
    "target_country": "PRK",
    "imposing_bodies": [
      {
        "name": "UN",
        "type": "comprehensive",
        "sectors_affected": ["Mining", "Labor", "Finance", "Energy"],
        "key_measures": ["Coal and mineral export ban", "Overseas labor restrictions", "Refined petroleum import caps"],
        "date_imposed": "2006-10-14"
      },
      {
        "name": "US",
        "type": "comprehensive",
        "sectors_affected": ["All Sectors"],
        "key_measures": ["North Korea Sanctions and Policy Enhancement Act", "Secondary sanctions on foreign banks"],
        "date_imposed": "2008-06-26"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -1.5,
      "trade_reduction_percent": 85.0,
      "defense_procurement_impact": "Critical shortages in specialized alloys and electronics; offset by illicit technical cooperation with Russia."
    },
    "evasion_methods": [
      "Cryptocurrency theft and cyber-heists",
      "Ship-to-ship transfers of coal and oil",
      "Illicit IT worker fraud abroad",
      "Diplomatic pouch misuse for prohibited goods"
    ],
    "enforcement_gaps": [
      "Collapse of UN Panel of Experts monitoring (2024)",
      "Minimal enforcement by China in border regions",
      "Direct military-technical exchange with Russia bypassing monitors"
    ]
  },
  {
    "target_country": "SYR",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Petroleum", "Construction", "Finance"],
        "key_measures": ["Caesar Act (partially waived 2025)", "General License 25 for recovery"],
        "date_imposed": "2011-04-29"
      },
      {
        "name": "EU",
        "type": "targeted",
        "sectors_affected": ["Energy", "Banking", "Technology"],
        "key_measures": ["Lifting of Central Bank asset freeze (2025)", "Arms embargo remained"],
        "date_imposed": "2011-05-09"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -1.0,
      "trade_reduction_percent": 60.0,
      "defense_procurement_impact": "Transitioning from war-time scarcity to reconstruction procurement; remains dependent on Iranian and Russian military logs."
    },
    "evasion_methods": [
      "Front companies in neighboring Levant states",
      "Bilateral barter agreements for reconstruction",
      "Use of non-sanctioned regional banks"
    ],
    "enforcement_gaps": [
      "Shift in international focus post-Assad regime fall",
      "Normalization of trade with regional neighbors",
      "Difficulty in monitoring reconstruction vs military-use imports"
    ]
  },
  {
    "target_country": "CHN (tech sector)",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Semiconductors", "AI", "Quantum Computing", "VCS"],
        "key_measures": ["Entity List designations", "Advanced chip export ban (Dec 2024)", "Outbound investment restrictions"],
        "date_imposed": "2022-10-07"
      },
      {
        "name": "EU",
        "type": "targeted",
        "sectors_affected": ["Cybersecurity"],
        "key_measures": ["Sanctions on I-Soon and Integrity Technology Group (2026)"],
        "date_imposed": "2026-03-01"
      },
      {
        "name": "UK",
        "type": "targeted",
        "sectors_affected": ["Cybersecurity"],
        "key_measures": ["Asset freezes on cyber-espionage entities"],
        "date_imposed": "2025-12-01"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -0.8,
      "trade_reduction_percent": 12.0,
      "defense_procurement_impact": "Deceleration of domestic high-end GPU manufacturing; increased pressure on domestic chip fabrication (SMIC)."
    },
    "evasion_methods": [
      "Redirecting chip orders via third-party distributors",
      "Indigenous tech development 'chokepoint' breakthroughs",
      "Talent poaching from Western tech firms",
      "Cloud access to restricted compute resources"
    ],
    "enforcement_gaps": [
      "Complexity of identifying end-users in large conglomerates",
      "Global reliance on Chinese supply chains limit secondary sanctions",
      "Emergence of domestic alternatives for many restricted tools"
    ]
  },
  {
    "target_country": "MMR",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Energy", "Finance", "Defense"],
        "key_measures": ["Jet fuel supplier sanctions", "Sanctions on Myanmar Foreign Trade Bank"],
        "date_imposed": "2021-02-11"
      },
      {
        "name": "EU",
        "type": "targeted",
        "sectors_affected": ["Mining", "Timber"],
        "key_measures": ["Asset freezes on junta leadership", "Ban on gems and timber imports"],
        "date_imposed": "2021-03-22"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -2.5,
      "trade_reduction_percent": 28.0,
      "defense_procurement_impact": "33% reduction in military procurement via international banking; severe jet fuel shortages impacting air operations."
    },
    "evasion_methods": [
      "Shifting funds to Myanmar Economic Bank (MEB)",
      "Rebranding junta structures (Dec 2025)",
      "Reliance on Thai financial institutions",
      "Smuggling of aviation fuel via border regions"
    ],
    "enforcement_gaps": [
      "Continued engagement by regional ASEAN partners",
      "Financial 'musical chairs' among state-controlled banks",
      "Informal jade and timber trade bypasses formal systems"
    ]
  },
  {
    "target_country": "VEN",
    "imposing_bodies": [
      {
        "name": "US",
        "type": "sectoral",
        "sectors_affected": ["Petroleum", "Gold", "Finance"],
        "key_measures": ["Oil export ban (reimposed 2025)", "Gold sector sanctions", "Central Bank asset freeze"],
        "date_imposed": "2019-01-28"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -8.0,
      "trade_reduction_percent": 55.0,
      "defense_procurement_impact": "Total loss of oil revenue for defense modernization; reliance on Iranian and Russian maintenance support."
    },
    "evasion_methods": [
      "Mandatory use of USDT for oil sales",
      "Dark fleet shipping with false location reporting",
      "Small-scale gold smuggling for liquidity",
      "Informal trade networks with regional allies"
    ],
    "enforcement_gaps": [
      "Humanitarian exemptions often exploited for state use",
      "Sophisticated use of stablecoins for state finance",
      "Black market premium for fuel in border regions"
    ]
  },
  {
    "target_country": "BLR",
    "imposing_bodies": [
      {
        "name": "EU",
        "type": "sectoral",
        "sectors_affected": ["Potash", "Energy", "Transport", "Finance"],
        "key_measures": ["Potash export ban", "SWIFT disconnection for major banks", "Industrial potential sanctions (2024)"],
        "date_imposed": "2020-10-02"
      },
      {
        "name": "US",
        "type": "targeted",
        "sectors_affected": ["Finance", "Defense"],
        "key_measures": ["Executive Order 14038", "Asset freezes on state-owned enterprises"],
        "date_imposed": "2021-08-09"
      }
    ],
    "impact_assessment": {
      "gdp_impact_percent": -1.2,
      "trade_reduction_percent": 30.0,
      "defense_procurement_impact": "Deep integration with Russian military-industrial complex provides a buffer but limits independent capability."
    },
    "evasion_methods": [
      "Re-exporting goods through Russian entities",
      "Barter trade for energy and raw materials",
      "Use of Russian financial infrastructure (SPFS)",
      "Informal labor and resource exchange"
    ],
    "enforcement_gaps": [
      "Complete porousness of the border with Russia",
      "Difficulty in distinguishing Belarusian vs Russian transshipments",
      "High dependency on Russian subsidies nullifies some pressure"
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
    <main className="flex flex-col min-h-screen bg-[#0A0A0F] text-slate-300 font-mono p-4 sm:p-8 overflow-x-hidden">
      <div className="max-w-[1400px] mx-auto w-full flex flex-col gap-12 animate-in fade-in duration-1000">
        
        <header className="flex flex-col gap-4 border-b border-white/5 pb-10 relative">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-500/10 blur-[120px] rounded-full pointer-events-none"></div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col gap-1">
              <div className="h-1 w-12 bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]"></div>
              <div className="h-1 w-8 bg-cyan-500/50"></div>
            </div>
            <h1 className="text-5xl font-black tracking-tighter text-white flex flex-col">
              <span className="text-xs text-cyan-500 tracking-[0.5em] font-bold mb-2">GEOPOLITICAL_ECONOMICS</span>
              SANCTIONS & ECONOMIC WARFARE
            </h1>
          </div>
          <p className="text-sm text-slate-400 tracking-wide max-w-2xl leading-relaxed italic border-l-2 border-white/5 pl-4">
            Real-time monitoring of global economic coercion, trade restrictions, and targeted entity tracking. 
            Automated assessment of GDP degradation, trade volume contraction, and military-industrial procurement bottlenecks.
          </p>
        </header>

        {/* Global Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-xl p-6 flex flex-col gap-2 group hover:border-cyan-500/30 transition-all duration-300">
             <span className="text-[10px] text-cyan-500 uppercase tracking-widest font-black">TOTAL_REGIMES_ACTIVE</span>
             <span className="text-4xl font-black text-white group-hover:text-cyan-400 transition-colors">{totalEntities}</span>
             <div className="w-full h-1 bg-white/5 mt-2 overflow-hidden">
                <div className="h-full bg-cyan-500 w-full animate-pulse"></div>
             </div>
          </div>
          
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-xl p-6 flex flex-col gap-2 group hover:border-red-500/30 transition-all duration-300">
             <span className="text-[10px] text-red-500 uppercase tracking-widest font-black">PEAK_COERCION_TARGET</span>
             <div className="flex items-baseline gap-3">
               <span className="text-4xl font-black text-white group-hover:text-red-400 transition-colors">{mostSanctioned.target_country}</span>
               <span className="text-xs text-slate-500 font-bold tracking-tighter uppercase">[{maxBodies}_BODIES]</span>
             </div>
             <div className="w-full h-1 bg-white/5 mt-2 overflow-hidden">
                <div className="h-full bg-red-500 w-full"></div>
             </div>
          </div>

          <div className="bg-slate-900/40 backdrop-blur-md border border-white/5 rounded-xl p-6 flex flex-col gap-2 group hover:border-amber-500/30 transition-all duration-300">
             <span className="text-[10px] text-amber-500 uppercase tracking-widest font-black">CRITICAL_SECTOR_PRESSURE</span>
             <div className="flex gap-2 text-[10px] text-slate-400 mt-1 flex-wrap font-black">
               {sortedSectors.map(([sec, count]) => (
                  <span key={sec} className="bg-black/40 border border-white/5 px-2 py-1 flex items-center gap-2 rounded hover:bg-amber-500/10 hover:text-amber-400 transition-colors">
                    {sec} <span className="text-slate-600">x{count}</span>
                  </span>
               ))}
             </div>
             <div className="w-full h-1 bg-white/5 mt-2 overflow-hidden">
                <div className="h-full bg-amber-500 w-[75%]"></div>
             </div>
          </div>
        </div>

        <section className="flex-1 w-full pb-20">
          <SanctionsTracker regimes={SANCTIONS_DATA} />
        </section>

      </div>

      {/* Background HUD Decor */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-cyan-500/5 blur-[150px] rounded-full"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-red-500/5 blur-[150px] rounded-full"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[1px] bg-white/5"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1px] h-full bg-white/5"></div>
      </div>
    </main>
  );
}
