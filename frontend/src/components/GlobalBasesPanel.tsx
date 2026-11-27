'use client'

import React, { useState, useMemo } from 'react';
import { FilterSelect } from '@/components/ui';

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
  air_base: "text-accent-breeze border-blue-900 bg-canvas-soft/20",
  naval_base: "text-accent-breeze border-cyan-900 bg-cyan-950/20",
  army_base: "text-accent-breeze border-hairline bg-canvas-soft",
  joint: "text-purple-400 border-purple-900 bg-purple-950/20",
  missile: "text-hostile border-red-900 bg-canvas-soft",
  space: "text-accent-sunset-soft border-amber-900 bg-canvas-soft",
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
    <div className="flex flex-col h-full w-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden relative">
      {/* Stats Bar */}
      <div className="grid grid-cols-4 divide-x divide-hairline bg-canvas-soft border-b border-hairline">
         <StatItem label="Total Bases" value={bases.length.toString()} />
         <StatItem label="Active Search" value={filteredBases.length.toString()} />
         <StatItem label="Filtered Force" value={`${(filteredBases.reduce((a, b) => a + b.personnel, 0) / 1000).toFixed(1)}k`} />
         <StatItem label="Theater Reach" value={countries.length.toString()} />
      </div>

      {/* Filter Controls */}
      <div className="p-4 bg-canvas-card/10 border-b border-hairline/50 flex flex-wrap items-center gap-4 shrink-0">
         <FilterSelect
           label="Filter bases by type"
           value={filter.type} 
           onChange={(e) => setFilter(f => ({ ...f, type: e.target.value }))}
           className="bg-slate-950 uppercase text-body px-2 py-1"
         >
           <option value="all">ALL TYPES</option>
           {types.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
         </FilterSelect>

         <FilterSelect
           label="Filter bases by country"
           value={filter.country} 
           onChange={(e) => setFilter(f => ({ ...f, country: e.target.value }))}
           className="bg-slate-950 uppercase text-body px-2 py-1"
         >
           <option value="all">ALL COUNTRIES</option>
           {countries.map(c => <option key={c} value={c}>{c}</option>)}
         </FilterSelect>

         <input 
           type="text" 
           aria-label="Search installations"
           placeholder="SEARCH INSTALLATIONS..." 
           value={filter.search}
           onChange={(e) => setFilter(f => ({ ...f, search: e.target.value }))}
           className="bg-slate-950 border border-hairline text-[11px] px-3 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-accent-breeze flex-1 min-w-[200px]"
         />

         <div className="flex items-center gap-2">
            <span className="text-[11px] font-normal text-body-mid uppercase">Group By Country</span>
            <button 
              type="button"
              role="switch"
              aria-checked={groupByCountry}
              aria-label="Group bases by country"
              onClick={() => setGroupByCountry(!groupByCountry)}
              className={`w-10 h-5 rounded-full border border-hairline relative transition-colors ${groupByCountry ? 'bg-canvas-soft/50' : 'bg-canvas-card'}`}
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
                 <h3 className="text-[11px] font-normal italic text-body-mid uppercase tracking-caption-mono-sm">{group}</h3>
                 <div className="flex-1 h-[1px] bg-slate-800/50" />
                 <span className="text-[11px] text-slate-700 font-normal">{list.length} SITES</span>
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
                className="px-8 py-2 bg-canvas-card border border-hairline hover:border-cyan-700 text-[11px] font-normal tracking-caption-mono-sm text-body hover:text-accent-breeze transition-all rounded"
              >
                FETCH NEXT RECORD SET ↴
              </button>
           </div>
         )}

         {filteredBases.length === 0 && (
           <div className="h-64 flex flex-col items-center justify-center opacity-20">
              <div className="w-12 h-[1px] bg-slate-500 mb-4" />
              <span className="text-[11px] uppercase font-normal tracking-caption-mono-sm">No matching installations found</span>
           </div>
         )}
      </div>
    </div>
  );
};

const BaseCard: React.FC<{ base: MilitaryBase }> = ({ base }) => (
  <div className="p-4 bg-canvas-card/20 border border-hairline rounded group hover:border-hairline transition-all cursor-default">
     <div className="flex justify-between items-start mb-3">
        <div>
           <h4 className="text-sm font-normal text-ink uppercase group-hover:text-accent-breeze transition-colors">{base.name}</h4>
           <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[11px] font-normal text-body-mid">{base.country_code}</span>
              <span className={`text-[11px] px-1.5 py-0.5 rounded border uppercase font-normal ${TYPE_COLORS[base.type]}`}>
                 {base.type.replace('_', ' ')}
              </span>
           </div>
        </div>
        <div className="text-right">
           <span className={`text-[11px] font-normal uppercase ${base.status === 'expanding' ? 'text-accent-breeze' : base.status === 'reduced' ? 'text-accent-sunset' : 'text-body-mid'}`}>
              {base.status}
           </span>
           <div className="text-[11px] font-normal text-body mt-0.5">{(base.personnel/1000).toFixed(1)}k PRS</div>
        </div>
     </div>
     
     <p className="text-[11px] text-body-mid leading-relaxed line-clamp-2 mb-4 italic">
        {base.strategic_role}
     </p>

     <div className="grid grid-cols-2 gap-2 border-t border-hairline/50 pt-3">
        <div className="flex flex-col">
           <span className="text-[11px] text-slate-700 font-normal uppercase">Primary Branch</span>
           <span className="text-[11px] text-body truncate">{base.branch}</span>
        </div>
        <div className="flex flex-col text-right">
           <span className="text-[11px] text-slate-700 font-normal uppercase">Coordinates</span>
           <span className="text-[11px] text-body font-mono tracking-tighter">
              {base.lat.toFixed(2)}, {base.lng.toFixed(2)}
           </span>
        </div>
     </div>
  </div>
);

const StatItem: React.FC<{ label: string, value: string }> = ({ label, value }) => (
  <div className="p-3 flex flex-col">
     <span className="text-[11px] text-body-mid font-normal uppercase tracking-tighter">{label}</span>
     <span className="text-xl font-normal text-ink italic tracking-tighter leading-none">{value}</span>
  </div>
);
