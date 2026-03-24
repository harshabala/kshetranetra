'use client'

import React, { useState, useMemo } from 'react';

interface MilitaryBase {
  name: string;
  country_code: string;
  lat: number;
  lng: number;
  type: "air_base" | "naval_base" | "army_base" | "joint" | "missile" | "space" | "cyber";
  branch: string;
  units_stationed: string[];
  aircraft_capacity: number | null;
  ship_capacity: number | null;
  personnel: number;
  status: "operational" | "reduced" | "expanding";
  strategic_role: string;
  runway_length_m: number | null;
}

interface Props {
  bases: MilitaryBase[];
}

const TYPE_COLORS: Record<string, string> = {
  air_base: "text-blue-400 border-blue-900 bg-blue-950/20",
  naval_base: "text-cyan-400 border-cyan-900 bg-cyan-950/20",
  army_base: "text-green-400 border-green-900 bg-green-950/20",
  joint: "text-purple-400 border-purple-900 bg-purple-950/20",
  missile: "text-red-400 border-red-900 bg-red-950/20",
  space: "text-amber-400 border-amber-900 bg-amber-950/20",
  cyber: "text-emerald-400 border-emerald-900 bg-emerald-950/20"
};

export const GlobalBasesPanel: React.FC<Props> = ({ bases }) => {
  const [filter, setFilter] = useState({ type: 'all', country: 'all', search: '' });
  const [limit, setLimit] = useState(20);
  const [groupByCountry, setGroupByCountry] = useState(false);

  const filteredBases = useMemo(() => {
    return bases.filter(b => {
      const typeMatch = filter.type === 'all' || b.type === filter.type;
      const countryMatch = filter.country === 'all' || b.country_code === filter.country;
      const searchMatch = b.name.toLowerCase().includes(filter.search.toLowerCase()) || 
                          b.strategic_role.toLowerCase().includes(filter.search.toLowerCase());
      return typeMatch && countryMatch && searchMatch;
    });
  }, [bases, filter]);

  const countries = Array.from(new Set(bases.map(b => b.country_code))).sort();
  const types = Array.from(new Set(bases.map(b => b.type))).sort();

  const groupedData = useMemo(() => {
    if (!groupByCountry) return { "All Installations": filteredBases.slice(0, limit) };
    const groups: Record<string, MilitaryBase[]> = {};
    filteredBases.slice(0, limit).forEach(b => {
      if (!groups[b.country_code]) groups[b.country_code] = [];
      groups[b.country_code].push(b);
    });
    return groups;
  }, [filteredBases, groupByCountry, limit]);

  return (
    <div className="flex flex-col h-full w-full bg-[#0A0A0F] text-slate-300 font-mono border border-slate-800 rounded-lg overflow-hidden shadow-2xl relative">
      {/* Stats Bar */}
      <div className="grid grid-cols-4 divide-x divide-slate-800 bg-slate-900/50 border-b border-slate-800">
         <StatItem label="Total Bases" value={bases.length.toString()} />
         <StatItem label="Active Search" value={filteredBases.length.toString()} />
         <StatItem label="Filtered Force" value={`${(filteredBases.reduce((a, b) => a + b.personnel, 0) / 1000).toFixed(1)}k`} />
         <StatItem label="Theater Reach" value={countries.length.toString()} />
      </div>

      {/* Filter Controls */}
      <div className="p-4 bg-slate-900/10 border-b border-slate-800/50 flex flex-wrap items-center gap-4 shrink-0">
         <select 
           value={filter.type} 
           onChange={(e) => setFilter(f => ({ ...f, type: e.target.value }))}
           className="bg-slate-950 border border-slate-800 text-[10px] uppercase font-bold text-slate-400 px-2 py-1 rounded"
         >
           <option value="all">ALL TYPES</option>
           {types.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
         </select>

         <select 
           value={filter.country} 
           onChange={(e) => setFilter(f => ({ ...f, country: e.target.value }))}
           className="bg-slate-950 border border-slate-800 text-[10px] uppercase font-bold text-slate-400 px-2 py-1 rounded"
         >
           <option value="all">ALL COUNTRIES</option>
           {countries.map(c => <option key={c} value={c}>{c}</option>)}
         </select>

         <input 
           type="text" 
           placeholder="SEARCH INSTALLATIONS..." 
           value={filter.search}
           onChange={(e) => setFilter(f => ({ ...f, search: e.target.value }))}
           className="bg-slate-950 border border-slate-800 text-[10px] px-3 py-1 rounded outline-none focus:border-cyan-500 flex-1 min-w-[200px]"
         />

         <div className="flex items-center gap-2">
            <span className="text-[9px] font-bold text-slate-600 uppercase">Group By Country</span>
            <button 
              onClick={() => setGroupByCountry(!groupByCountry)}
              className={`w-10 h-5 rounded-full border border-slate-700 relative transition-colors ${groupByCountry ? 'bg-cyan-900/50' : 'bg-slate-900'}`}
            >
               <div className={`absolute top-1 w-2.5 h-2.5 rounded-full transition-all ${groupByCountry ? 'right-1 bg-cyan-400' : 'left-1 bg-slate-600'}`} />
            </button>
         </div>
      </div>

      {/* List Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-8 scrollbar-hide">
         {Object.entries(groupedData).map(([group, list]) => (
           <div key={group} className="space-y-4">
              <div className="flex items-center gap-4">
                 <h3 className="text-[10px] font-black italic text-slate-600 uppercase tracking-[0.2em]">{group}</h3>
                 <div className="flex-1 h-[1px] bg-slate-800/50" />
                 <span className="text-[9px] text-slate-700 font-bold">{list.length} SITES</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {list.map((base, i) => (
                   <BaseCard key={`${base.name}-${i}`} base={base} />
                 ))}
              </div>
           </div>
         ))}

         {filteredBases.length > limit && (
           <div className="flex justify-center pt-8 pb-4">
              <button 
                onClick={() => setLimit(l => l + 20)}
                className="px-8 py-2 bg-slate-900 border border-slate-800 hover:border-cyan-700 text-[10px] font-black tracking-widest text-slate-400 hover:text-cyan-400 transition-all rounded"
              >
                FETCH NEXT RECORD SET ↴
              </button>
           </div>
         )}

         {filteredBases.length === 0 && (
           <div className="h-64 flex flex-col items-center justify-center opacity-20">
              <div className="w-12 h-[1px] bg-slate-500 mb-4" />
              <span className="text-[10px] uppercase font-bold tracking-widest">No matching installations found</span>
           </div>
         )}
      </div>
    </div>
  );
};

const BaseCard: React.FC<{ base: MilitaryBase }> = ({ base }) => (
  <div className="p-4 bg-slate-900/20 border border-slate-800 rounded group hover:border-slate-600 transition-all cursor-default">
     <div className="flex justify-between items-start mb-3">
        <div>
           <h4 className="text-sm font-black text-white uppercase group-hover:text-cyan-400 transition-colors">{base.name}</h4>
           <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-bold text-slate-500">{base.country_code}</span>
              <span className={`text-[8px] px-1.5 py-0.5 rounded border uppercase font-black ${TYPE_COLORS[base.type]}`}>
                 {base.type.replace('_', ' ')}
              </span>
           </div>
        </div>
        <div className="text-right">
           <span className={`text-[8px] font-bold uppercase ${base.status === 'expanding' ? 'text-cyan-500' : base.status === 'reduced' ? 'text-amber-500' : 'text-slate-600'}`}>
              {base.status}
           </span>
           <div className="text-[10px] font-black text-slate-400 mt-0.5">{(base.personnel/1000).toFixed(1)}k PRS</div>
        </div>
     </div>
     
     <p className="text-[10px] text-slate-500 leading-relaxed line-clamp-2 mb-4 italic">
        {base.strategic_role}
     </p>

     <div className="grid grid-cols-2 gap-2 border-t border-slate-800/50 pt-3">
        <div className="flex flex-col">
           <span className="text-[8px] text-slate-700 font-bold uppercase">Primary Branch</span>
           <span className="text-[9px] text-slate-400 truncate">{base.branch}</span>
        </div>
        <div className="flex flex-col text-right">
           <span className="text-[8px] text-slate-700 font-bold uppercase">Coordinates</span>
           <span className="text-[9px] text-slate-400 font-mono tracking-tighter">
              {base.lat.toFixed(2)}, {base.lng.toFixed(2)}
           </span>
        </div>
     </div>
  </div>
);

const StatItem: React.FC<{ label: string, value: string }> = ({ label, value }) => (
  <div className="p-3 flex flex-col">
     <span className="text-[9px] text-slate-600 font-bold uppercase tracking-tighter">{label}</span>
     <span className="text-xl font-black text-white italic tracking-tighter leading-none">{value}</span>
  </div>
);
