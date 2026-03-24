'use client'

import React from 'react';
import { TerrainAnalyzer } from '@/components/TerrainAnalyzer';

const terrainProfiles = [
  {
    "id": "siachen-glacier",
    "name": "Siachen Glacier",
    "region": "Himalayas / South Asia",
    "terrain_type": "arctic",
    "elevation_range_m": { "min": 3600, "max": 5753 },
    "climate": "Ultra-cold arctic, temperatures below -50°C",
    "key_features": ["Glacial crevasses", "Avalanche zones", "Saltoro Ridge"],
    "military_implications": {
      "mobility": "Extremely low; limited to foot patrols and specialized high-altitude vehicles.",
      "concealment": "High due to rugged peaks, but low infrared signature due to extreme cold.",
      "logistics": "Nightmare; dependent on heavy-lift helicopters (Cheetal/Dhruv) and porters.",
      "air_operations": "High risk; thin air reduces lift capacity; frequent blizzards.",
      "special_considerations": ["Altitude sickness (HAPE/HACE)", "Frostbite", "Weapon jamming due to ice"]
    },
    "historical_battles": ["Operation Meghdoot (1984)"],
    "chokepoints": [
      { "name": "Bilafrond La", "lat": 35.58, "lng": 77.0, "strategic_value": "Key pass connecting Pakistan-controlled areas to the glacier." }
    ]
  },
  {
    "id": "suwalki-gap",
    "name": "Suwalki Gap",
    "region": "Eastern Europe",
    "terrain_type": "plains",
    "elevation_range_m": { "min": 100, "max": 250 },
    "climate": "Temperate continental",
    "key_features": ["Rolling hills", "Dense forests", "Narrow corridor"],
    "military_implications": {
      "mobility": "High for armor; well-developed road network but limited by bottleneck geometry.",
      "concealment": "Moderate in forested areas; low in open farmland.",
      "logistics": "Critical; only land link between Baltic States and NATO Europe.",
      "air_operations": "Standard; high density of AA systems expected from Kaliningrad/Belarus.",
      "special_considerations": ["Electronic warfare (EW) zone", "Pre-positioned bridge layers needed"]
    },
    "historical_battles": ["WWII Eastern Front maneuvers"],
    "chokepoints": [
      { "name": "Suwalki Corridor", "lat": 54.1, "lng": 23.0, "strategic_value": "Narrow 100km strip separating Kaliningrad from Belarus." }
    ]
  },
  {
    "id": "strait-of-hormuz",
    "name": "Strait of Hormuz",
    "region": "Middle East",
    "terrain_type": "littoral",
    "elevation_range_m": { "min": -100, "max": 0 },
    "climate": "Arid maritime, extreme heat",
    "key_features": ["Shallow transit lanes", "Island outposts (Abu Musa)", "Musandam Peninsula"],
    "military_implications": {
      "mobility": "Restricted naval maneuver; narrow shipping lanes (2 miles wide).",
      "concealment": "Low for large vessels; high for small fast-attack craft (FAC) and subs.",
      "logistics": "Global energy chokepoint; mine-clearing capability is vital.",
      "air_operations": "Dense coverage; within range of land-based ASM batteries.",
      "special_considerations": ["Mine warfare", "Swarm boat tactics", "Anti-ship cruise missile (ASCM) threat"]
    },
    "historical_battles": ["Operation Praying Mantis (1988)"],
    "chokepoints": [
      { "name": "Hormuz Transit Lane", "lat": 26.56, "lng": 56.25, "strategic_value": "Flow of 20% of global oil." }
    ]
  },
  {
    "id": "taiwan-strait",
    "name": "Taiwan Strait",
    "region": "East Asia",
    "terrain_type": "littoral",
    "elevation_range_m": { "min": -70, "max": 0 },
    "climate": "Humid subtropical, typhoon prone",
    "key_features": ["Shallow shelf", "Kinmen/Matsu islands", "Penghu archipelago"],
    "military_implications": {
      "mobility": "Limited sea state windows for amphibious landing (April/October).",
      "concealment": "Difficult across 180km gap; high satellite/radar surveillance.",
      "logistics": "Massive sea-lift requirement; port capture is essential.",
      "air_operations": "High intensity; contested 'Median Line'.",
      "special_considerations": ["Amphibious assault complexity", "A2/AD bubbles", "Anti-submarine warfare (ASW)"]
    },
    "historical_battles": ["First Taiwan Strait Crisis (1954)"],
    "chokepoints": [
      { "name": "The Median Line", "lat": 24.5, "lng": 119.8, "strategic_value": "De facto border in the strait." }
    ]
  },
  {
    "id": "donbas-plains",
    "name": "Donbas Plains",
    "region": "Eastern Europe",
    "terrain_type": "plains",
    "elevation_range_m": { "min": 50, "max": 300 },
    "climate": "Steppe, muddy transitions (Rasputitsa)",
    "key_features": ["Terrikons (slag heaps)", "River lines (Siverskyi Donets)", "Industrial clusters"],
    "military_implications": {
      "mobility": "High in summer/winter; near-zero in spring/autumn mud seasons.",
      "concealment": "Minimal; depends on tree lines and industrial ruins.",
      "logistics": "Rail-dependent; dense rail network facilitates heavy armor movement.",
      "air_operations": "Lethal for low-altitude flight due to MANPADS density.",
      "special_considerations": ["Urban siege warfare", "Artillery duel dominance", "Trench networks"]
    },
    "historical_battles": ["Battle of Debaltseve (2015)", "Battle of Bakhmut (2023)"],
    "chokepoints": [
      { "name": "Siverskyi Donets River Crossing", "lat": 48.9, "lng": 38.1, "strategic_value": "Natural defensive barrier." }
    ]
  }
];

export default function TerrainPage() {
  const maxElev = Math.max(...terrainProfiles.map(p => p.elevation_range_m.max));
  const terrainCounts = terrainProfiles.reduce((acc: any, p) => {
    acc[p.terrain_type] = (acc[p.terrain_type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-8 font-mono">
      <div className="border-b border-slate-800 pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="text-blue-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Geospatial Intelligence</div>
          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">
            Terrain & Environment
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-2xl italic">
            Detailed environmental profiling of global tactical theaters. Analysis of elevation, climate, and strategic chokepoints.
          </p>
        </div>

        <div className="flex gap-8 bg-slate-900/40 p-6 border border-slate-800 rounded-lg shadow-inner">
           <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-black mb-1">Max Elevation Analyzed</span>
              <span className="text-2xl font-black text-white italic tracking-tighter">{maxElev}M</span>
           </div>
           <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 uppercase font-black mb-1">Primary Theatere Type</span>
              <span className="text-2xl font-black text-blue-500 italic tracking-tighter">PLAINS / LITTORAL</span>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
         <div className="xl:col-span-3">
            <TerrainAnalyzer profiles={terrainProfiles as any} />
         </div>
         <div className="space-y-6">
            <h3 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
              <span className="w-1 h-3 bg-blue-500" /> Terrain Type Breakdown
            </h3>
            <div className="space-y-4">
               {Object.entries(terrainCounts).map(([type, count]) => (
                 <div key={type} className="flex flex-col gap-1">
                    <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400">
                       <span>{type.replace('_', ' ')}</span>
                       <span>{count as number}</span>
                    </div>
                    <div className="h-1 bg-slate-900 rounded-full">
                       <div className="h-full bg-blue-500" style={{ width: `${((count as number) / terrainProfiles.length) * 100}%` }} />
                    </div>
                 </div>
               ))}
            </div>
            <div className="p-4 bg-slate-900/20 border border-slate-800 text-[10px] text-slate-500 leading-relaxed uppercase italic">
               Heuristic: Tactical mobility coefficients are adjusted for climate-specific mechanical wear and logistics throughput limits.
            </div>
         </div>
      </div>
    </div>
  );
}
