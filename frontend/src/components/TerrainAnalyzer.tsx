'use client'

import React, { useState, useMemo } from 'react';

interface TerrainProfile {
  id: string;
  name: string;
  region: string;
  terrain_type: "desert" | "arctic" | "jungle" | "mountain" | "urban" | "plains" | "littoral" | "archipelago";
  elevation_range_m: { min: number, max: number };
  climate: string;
  key_features: string[];
  military_implications: {
    mobility: string;
    concealment: string;
    logistics: string;
    air_operations: string;
    special_considerations: string[];
  };
  historical_battles: string[];
  chokepoints: Array<{ name: string, lat: number, lng: number, strategic_value: string }>;
}

interface Props {
  profiles: TerrainProfile[];
}

const TYPE_ICONS: Record<string, string> = {
  desert: "🏜️",
  arctic: "❄️",
  jungle: "🌿",
  mountain: "🏔️",
  urban: "🏙️",
  plains: "🌾",
  littoral: "🌊",
  archipelago: "🏝️"
};

export const TerrainAnalyzer: React.FC<Props> = ({ profiles }) => {
  const [selectedA, setSelectedA] = useState<string>(profiles[0]?.id || "");
  const [selectedB, setSelectedB] = useState<string | null>(null);

  const profileA = useMemo(() => profiles.find(p => p.id === selectedA), [profiles, selectedA]);
  const profileB = useMemo(() => profiles.find(p => p.id === selectedB), [profiles, selectedB]);

  return (
    <div className="flex flex-col w-full h-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden relative">
      {/* Search/Filter Bar */}
      <div className="p-4 bg-canvas-soft border-b border-hairline flex items-center justify-between gap-4 z-10 shrink-0">
         <div className="flex items-center gap-4">
            <TerrainSelect value={selectedA} onChange={setSelectedA} options={profiles} label="Primary Analysis" />
            <div className="h-6 w-[1px] bg-slate-800" />
            <button 
              onClick={() => setSelectedB(selectedB ? null : profiles.find(p => p.id !== selectedA)?.id || null)}
              className={`text-[11px] px-3 py-1 border transition-all ${selectedB ? 'bg-hostile/20 border-hostile text-hostile' : 'bg-slate-800 border-hairline text-body hover:text-ink'}`}
            >
              {selectedB ? 'CLOSE COMPARISON' : 'ADD COMPARISON'}
            </button>
         </div>
         <div className="text-[11px] tracking-caption-mono-sm text-body-mid font-normal uppercase">Environment Intel v3.1</div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Panel A */}
        <div className={`flex-1 overflow-y-auto p-6 transition-all duration-500 ${selectedB ? 'border-r border-hairline' : ''}`}>
           {profileA && <TerrainViewer profile={profileA} isComparison={!!selectedB} />}
        </div>

        {/* Comparison Panel B */}
        {selectedB && profileB && (
          <div className="flex-1 overflow-y-auto p-6 animate-in slide-in-from-right duration-500">
             <div className="mb-4 flex items-center justify-between">
                <TerrainSelect value={selectedB} onChange={setSelectedB} options={profiles.filter(p => p.id !== selectedA)} label="Compare With" />
             </div>
             <TerrainViewer profile={profileB} isComparison={true} />
          </div>
        )}
      </div>
    </div>
  );
};

const TerrainViewer: React.FC<{ profile: TerrainProfile; isComparison: boolean }> = ({ profile, isComparison }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-2xl">{TYPE_ICONS[profile.terrain_type]}</span>
          <h2 className="text-2xl font-normal text-ink uppercase tracking-tighter italic">{profile.name}</h2>
        </div>
        <div className="flex items-center gap-3">
           <span className="text-[11px] text-body-mid uppercase font-normal">{profile.region}</span>
           <span className="px-2 py-0.5 bg-canvas-card/30 text-accent-breeze border border-blue-800 rounded text-[11px] font-normal uppercase">{profile.terrain_type}</span>
           <span className="text-[11px] text-body-mid">ALT: {profile.elevation_range_m.min}m - {profile.elevation_range_m.max}m</span>
        </div>
      </div>

      {/* Elevation Mini Chart (SVG) */}
      <div className="h-24 bg-canvas-soft border border-hairline rounded relative overflow-hidden group">
         <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <defs>
               <linearGradient id={`grad-${profile.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
               </linearGradient>
            </defs>
            <path 
              d={generateElevationPath(profile.terrain_type)} 
              fill={`url(#grad-${profile.id})`}
              className="transition-all duration-500"
            />
            <path 
              d={generateElevationPath(profile.terrain_type)} 
              fill="none" 
              stroke="#3b82f6" 
              strokeWidth="1" 
              className="opacity-60"
            />
         </svg>
         <div className="absolute bottom-2 left-2 text-[11px] text-slate-700 font-normal uppercase">Elevation Variance Profile</div>
         <div className="absolute top-2 right-2 flex flex-col items-end opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-[11px] font-normal text-ink uppercase">{profile.climate}</span>
         </div>
      </div>

      {/* Key Features */}
      <div className="flex flex-wrap gap-2">
         {profile.key_features.map((f, i) => (
           <span key={i} className="px-2 py-0.5 bg-canvas-card border border-hairline rounded text-[11px] text-body">
             {f}
           </span>
         ))}
      </div>

      {/* Military Implications Grid */}
      <div className="grid grid-cols-1 gap-2">
         <ImplicationRow label="Mobility" value={profile.military_implications.mobility} icon="🛞" />
         <ImplicationRow label="Concealment" value={profile.military_implications.concealment} icon="🌚" />
         <ImplicationRow label="Logistics" value={profile.military_implications.logistics} icon="📦" />
         <ImplicationRow label="Air Operations" value={profile.military_implications.air_operations} icon="🛸" />
         <div className="p-3 bg-red-950/10 border border-red-900/20 rounded">
            <span className="text-[11px] font-normal text-hostile uppercase mb-2 block">Tactical Hazards</span>
            <ul className="space-y-1">
               {profile.military_implications.special_considerations.map((sc, i) => (
                 <li key={i} className="text-[11px] text-hostile/80 flex items-center gap-2">
                   <div className="w-1 h-1 bg-red-600 rounded-full" /> {sc}
                 </li>
               ))}
            </ul>
         </div>
      </div>

      {!isComparison && (
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-hairline opacity-60 hover:opacity-100 transition-opacity">
           <div>
              <span className="text-[11px] text-body-mid font-normal uppercase mb-3 block italic tracking-caption-mono-sm">Combat History</span>
              <ul className="space-y-1">
                 {profile.historical_battles.map((b, i) => (
                   <li key={i} className="text-[11px] text-body">⚔️ {b}</li>
                 ))}
              </ul>
           </div>
           <div>
              <span className="text-[11px] text-body-mid font-normal uppercase mb-3 block italic tracking-caption-mono-sm">Chokepoints</span>
              <ul className="space-y-1">
                 {profile.chokepoints.map((cp, i) => (
                   <li key={i} className="text-[11px] text-body flex flex-col">
                      <span className="text-ink font-normal">{cp.name}</span>
                      <span className="text-[11px] opacity-70">{cp.strategic_value}</span>
                   </li>
                 ))}
              </ul>
           </div>
        </div>
      )}
    </div>
  );
};

const ImplicationRow: React.FC<{ label: string; value: string; icon: string }> = ({ label, value, icon }) => (
  <div className="p-3 bg-canvas-soft border border-hairline rounded flex gap-4 items-start group hover:border-hairline transition-colors">
     <span className="text-lg opacity-40 group-hover:opacity-100">{icon}</span>
     <div>
        <span className="text-[11px] font-normal text-body-mid uppercase block">{label}</span>
        <p className="text-[11px] text-body leading-snug">{value}</p>
     </div>
  </div>
);

const TerrainSelect: React.FC<{ value: string; onChange: (v: string) => void; options: TerrainProfile[]; label: string }> = ({ value, onChange, options, label }) => (
  <div className="flex flex-col">
    <span className="text-[11px] text-body-mid font-normal uppercase mb-1">{label}</span>
    <select 
      aria-label={label}
      value={value} 
      onChange={(e) => onChange(e.target.value)}
      className="bg-slate-950 border border-hairline text-xs font-normal text-ink px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-hairline transition-colors"
    >
      {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  </div>
);

// Deterministic random path based on terrain type
const generateElevationPath = (type: string) => {
  const points = 20;
  let path = "M 0 100 ";
  const seed = type.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  
  for (let i = 1; i <= points; i++) {
    const x = (i / points) * 100;
    let y = 50;
    
    if (type === 'mountain') y = 10 + (Math.sin(i + seed) * 30 + (i % 2 === 0 ? 10 : 40));
    else if (type === 'arctic') y = 40 + (Math.sin(i * 0.5 + seed) * 15);
    else if (type === 'desert') y = 60 + (Math.sin(i * 0.3 + seed) * 10);
    else if (type === 'plains') y = 70 + (Math.sin(i * 0.2 + seed) * 5);
    else if (type === 'littoral') y = 90 - (i < points / 2 ? (points / 2 - i) * 5 : 0);
    else y = 50 + (Math.sin(i + seed) * 20);
    
    path += `L ${x * 10} ${y} `; // Multiply x by 10 for better SVG width scaling
  }
  
  path += "L 1000 100 Z";
  return path;
};
