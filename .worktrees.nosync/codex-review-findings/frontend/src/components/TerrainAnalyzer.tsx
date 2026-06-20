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
    <div className="flex flex-col w-full h-full bg-[#0A0A0F] text-slate-300 font-mono border border-slate-800 rounded-lg overflow-hidden shadow-2xl relative">
      {/* Search/Filter Bar */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between gap-4 z-10 shrink-0">
         <div className="flex items-center gap-4">
            <TerrainSelect value={selectedA} onChange={setSelectedA} options={profiles} label="Primary Analysis" />
            <div className="h-6 w-[1px] bg-slate-800" />
            <button 
              onClick={() => setSelectedB(selectedB ? null : profiles.find(p => p.id !== selectedA)?.id || null)}
              className={`text-[10px] px-3 py-1 border transition-all ${selectedB ? 'bg-red-500/20 border-red-500 text-red-500' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
            >
              {selectedB ? 'CLOSE COMPARISON' : 'ADD COMPARISON'}
            </button>
         </div>
         <div className="text-[10px] tracking-widest text-slate-600 font-black uppercase">Environment Intel v3.1</div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Panel A */}
        <div className={`flex-1 overflow-y-auto p-6 transition-all duration-500 ${selectedB ? 'border-r border-slate-800' : ''}`}>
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
          <h2 className="text-2xl font-black text-white uppercase tracking-tighter italic">{profile.name}</h2>
        </div>
        <div className="flex items-center gap-3">
           <span className="text-[10px] text-slate-500 uppercase font-black">{profile.region}</span>
           <span className="px-2 py-0.5 bg-blue-900/30 text-blue-400 border border-blue-800 rounded text-[9px] font-bold uppercase">{profile.terrain_type}</span>
           <span className="text-[10px] text-slate-600">ALT: {profile.elevation_range_m.min}m - {profile.elevation_range_m.max}m</span>
        </div>
      </div>

      {/* Elevation Mini Chart (SVG) */}
      <div className="h-24 bg-slate-900/50 border border-slate-800 rounded relative overflow-hidden group">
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
              className="transition-all duration-1000"
            />
            <path 
              d={generateElevationPath(profile.terrain_type)} 
              fill="none" 
              stroke="#3b82f6" 
              strokeWidth="1" 
              className="opacity-60"
            />
         </svg>
         <div className="absolute bottom-2 left-2 text-[8px] text-slate-700 font-bold uppercase">Elevation Variance Profile</div>
         <div className="absolute top-2 right-2 flex flex-col items-end opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="text-[9px] font-bold text-white uppercase">{profile.climate}</span>
         </div>
      </div>

      {/* Key Features */}
      <div className="flex flex-wrap gap-2">
         {profile.key_features.map((f, i) => (
           <span key={i} className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px] text-slate-400">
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
            <span className="text-[9px] font-black text-red-500 uppercase mb-2 block">Tactical Hazards</span>
            <ul className="space-y-1">
               {profile.military_implications.special_considerations.map((sc, i) => (
                 <li key={i} className="text-[10px] text-red-400/80 flex items-center gap-2">
                   <div className="w-1 h-1 bg-red-600 rounded-full" /> {sc}
                 </li>
               ))}
            </ul>
         </div>
      </div>

      {!isComparison && (
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800 opacity-60 hover:opacity-100 transition-opacity">
           <div>
              <span className="text-[10px] text-slate-600 font-black uppercase mb-3 block italic tracking-widest">Combat History</span>
              <ul className="space-y-1">
                 {profile.historical_battles.map((b, i) => (
                   <li key={i} className="text-[11px] text-slate-400">⚔️ {b}</li>
                 ))}
              </ul>
           </div>
           <div>
              <span className="text-[10px] text-slate-600 font-black uppercase mb-3 block italic tracking-widest">Chokepoints</span>
              <ul className="space-y-1">
                 {profile.chokepoints.map((cp, i) => (
                   <li key={i} className="text-[11px] text-slate-400 flex flex-col">
                      <span className="text-white font-bold">{cp.name}</span>
                      <span className="text-[9px] opacity-70">{cp.strategic_value}</span>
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
  <div className="p-3 bg-slate-900/30 border border-slate-800 rounded flex gap-4 items-start group hover:border-slate-600 transition-colors">
     <span className="text-lg opacity-40 group-hover:opacity-100">{icon}</span>
     <div>
        <span className="text-[10px] font-black text-slate-500 uppercase block">{label}</span>
        <p className="text-[11px] text-slate-400 leading-snug">{value}</p>
     </div>
  </div>
);

const TerrainSelect: React.FC<{ value: string; onChange: (v: string) => void; options: TerrainProfile[]; label: string }> = ({ value, onChange, options, label }) => (
  <div className="flex flex-col">
    <span className="text-[8px] text-slate-600 font-bold uppercase mb-1">{label}</span>
    <select 
      value={value} 
      onChange={(e) => onChange(e.target.value)}
      className="bg-slate-950 border border-slate-800 text-xs font-bold text-white px-2 py-1 rounded outline-none focus:border-blue-500 transition-colors"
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
