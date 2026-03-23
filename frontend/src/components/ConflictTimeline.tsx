'use client';

import React, { useState, useMemo } from 'react';

export interface ConflictParty {
  name: string;
  role: "aggressor" | "defender" | "coalition";
}

export interface ConflictEvent {
  event: string;
  date: string;
  significance: string;
}

export interface HistoricalConflict {
  id: string;
  name: string;
  year_start: number;
  year_end: number;
  parties: ConflictParty[];
  theater: string;
  terrain: string;
  outcome: string;
  duration_days: number;
  casualties: { side_a: number; side_b: number; civilian: number };
  key_lessons: string[];
  turning_points: ConflictEvent[];
  weapons_systems_decisive: string[];
  strategic_mistakes: string[];
  parallels_to_current: string[];
}

interface ConflictTimelineProps {
  conflicts: HistoricalConflict[];
}

function getDecadeColor(year: number) {
  if (year >= 2020) return 'text-red-400 border-red-500/50 bg-red-500/10 shadow-red-900/20';
  if (year >= 2010) return 'text-amber-400 border-amber-500/50 bg-amber-500/10 shadow-amber-900/20';
  if (year >= 2000) return 'text-green-400 border-green-500/50 bg-green-500/10 shadow-green-900/20';
  if (year >= 1990) return 'text-cyan-400 border-cyan-500/50 bg-cyan-500/10 shadow-cyan-900/20';
  if (year >= 1980) return 'text-blue-400 border-blue-500/50 bg-blue-500/10 shadow-blue-900/20';
  return 'text-purple-400 border-purple-500/50 bg-purple-500/10 shadow-purple-900/20'; 
}

function getDecadeDotColor(year: number) {
  if (year >= 2020) return 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.7)]';
  if (year >= 2010) return 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.7)]';
  if (year >= 2000) return 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.7)]';
  if (year >= 1990) return 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.7)]';
  if (year >= 1980) return 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.7)]';
  return 'bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.7)]';
}

function getRoleColor(role: string) {
  if (role === 'aggressor') return 'bg-red-950/50 text-red-300 border-red-800/50';
  if (role === 'defender') return 'bg-blue-950/50 text-blue-300 border-blue-800/50';
  return 'bg-slate-800/50 text-slate-300 border-slate-700/50';
}

export default function ConflictTimeline({ conflicts }: ConflictTimelineProps) {
  const [filterTheater, setFilterTheater] = useState<string>('ALL');
  const [filterTerrain, setFilterTerrain] = useState<string>('ALL');
  const [filterOutcome, setFilterOutcome] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const theaters = useMemo(() => Array.from(new Set(conflicts.map(c => c.theater))).sort(), [conflicts]);
  
  const terrains = useMemo(() => {
     const set = new Set<string>();
     conflicts.forEach(c => {
       c.terrain.split('/').forEach(t => set.add(t.trim()));
     });
     return Array.from(set).sort();
  }, [conflicts]);
  
  const outcomes = useMemo(() => {
     if(conflicts.length === 0) return [];
     const set = new Set<string>();
     conflicts.forEach(c => {
       if (c.outcome.toLowerCase().includes('victory') && !c.outcome.toLowerCase().includes('ongoing')) set.add('Victory');
       else if (c.outcome.toLowerCase().includes('ongoing')) set.add('Ongoing');
       else if (c.outcome.toLowerCase().includes('stalemate')) set.add('Stalemate');
       else set.add('Other');
     });
     return Array.from(set).sort();
  }, [conflicts]);

  const sortedAndFiltered = useMemo(() => {
    let result = [...conflicts].sort((a, b) => b.year_start - a.year_start);
    
    if (filterTheater !== 'ALL') {
      result = result.filter(c => c.theater === filterTheater);
    }
    if (filterTerrain !== 'ALL') {
      result = result.filter(c => c.terrain.includes(filterTerrain));
    }
    if (filterOutcome !== 'ALL') {
      result = result.filter(c => {
        if (filterOutcome === 'Victory') return c.outcome.toLowerCase().includes('victory') && !c.outcome.toLowerCase().includes('ongoing');
        if (filterOutcome === 'Ongoing') return c.outcome.toLowerCase().includes('ongoing');
        if (filterOutcome === 'Stalemate') return c.outcome.toLowerCase().includes('stalemate');
        return !c.outcome.toLowerCase().includes('victory') && !c.outcome.toLowerCase().includes('ongoing') && !c.outcome.toLowerCase().includes('stalemate');
      });
    }

    return result;
  }, [conflicts, filterTheater, filterTerrain, filterOutcome]);

  const formatNumber = (num: number) => new Intl.NumberFormat('en-US').format(num);

  return (
    <div className="w-full flex flex-col gap-8 text-slate-300 font-mono">
      {/* Filters HUD */}
      <div className="flex flex-wrap gap-4 items-center bg-slate-900/50 p-4 border border-slate-800 rounded-lg relative before:absolute before:top-[-1px] before:left-[-1px] before:w-8 before:h-8 before:border-t-2 before:border-l-2 before:border-cyan-500">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 uppercase tracking-widest font-bold">Theater</span>
          <select 
            value={filterTheater} 
            onChange={e => setFilterTheater(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-xs px-2 py-1 outline-none focus:border-cyan-500 text-cyan-400"
          >
            <option value="ALL">ALL THEATERS</option>
            {theaters.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 uppercase tracking-widest font-bold">Terrain</span>
          <select 
            value={filterTerrain} 
            onChange={e => setFilterTerrain(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-xs px-2 py-1 outline-none focus:border-cyan-500 text-cyan-400"
          >
            <option value="ALL">ALL TERRAINS</option>
            {terrains.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 uppercase tracking-widest font-bold">Outcome</span>
          <select 
            value={filterOutcome} 
            onChange={e => setFilterOutcome(e.target.value)}
            className="bg-slate-950 border border-slate-700 text-xs px-2 py-1 outline-none focus:border-cyan-500 text-cyan-400"
          >
            <option value="ALL">ALL OUTCOMES</option>
            {outcomes.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div className="ml-auto text-xs text-slate-500">
           {sortedAndFiltered.length} RECORDS MATCHED
        </div>
      </div>

      {/* Timeline */}
      <div className="relative pl-4 sm:pl-8 border-l border-slate-800 ml-4 sm:ml-8 flex flex-col gap-10">
        {sortedAndFiltered.map((conflict) => {
          const isExpanded = expandedId === conflict.id;
          const decadeClass = getDecadeColor(conflict.year_start);
          const dotClass = getDecadeDotColor(conflict.year_start);
          
          return (
            <div key={conflict.id} className="relative group">
              {/* Timeline Dot */}
              <div className={`absolute -left-[21px] sm:-left-[37px] top-4 w-3 h-3 rounded-full border-2 border-slate-950 ${dotClass} group-hover:scale-150 transition-transform`} />
              
              {/* Conflict Card */}
              <div 
                className={`flex flex-col border border-slate-800 bg-slate-900/40 rounded-lg overflow-hidden transition-all duration-300 ${isExpanded ? 'ring-1 ring-cyan-500/50 shadow-lg shadow-cyan-900/10' : 'hover:border-slate-600 cursor-pointer'}`}
                onClick={() => !isExpanded && setExpandedId(conflict.id)}
              >
                {/* Header */}
                <div className="p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex justify-between items-start flex-wrap gap-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${decadeClass}`}>
                          {conflict.year_start}{conflict.year_start !== conflict.year_end ? `–${conflict.year_end}` : ''}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black text-slate-100 uppercase tracking-tight">
                          {conflict.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>{conflict.theater}</span>
                        <span>•</span>
                        <span>{conflict.terrain}</span>
                        <span>•</span>
                        <span className="text-slate-400">{conflict.duration_days} DAYS</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-col items-end gap-2">
                       <span className={`text-[10px] uppercase font-bold tracking-widest text-slate-300 border px-2 py-1 rounded-sm ${conflict.outcome.toLowerCase().includes('victory') && !conflict.outcome.toLowerCase().includes('ongoing') ? 'bg-green-900/30 text-green-400 border-green-800/50' : conflict.outcome.toLowerCase().includes('ongoing') ? 'bg-amber-900/30 text-amber-500 border-amber-800/50' : 'bg-slate-800/50 border-slate-700'}`}>
                        {conflict.outcome}
                      </span>
                    </div>
                  </div>

                  {/* Parties */}
                  <div className="flex gap-2 flex-wrap items-center mt-2">
                    <span className="text-[10px] uppercase text-slate-500 mr-2">Parties:</span>
                    {conflict.parties.map((p, idx) => (
                      <span key={idx} className={`text-[10px] uppercase border px-2 py-0.5 rounded-sm ${getRoleColor(p.role)}`}>
                        {p.name} <span className="opacity-50 ml-1">({p.role.charAt(0)})</span>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/50 grid grid-cols-1 md:grid-cols-2 gap-8 text-sm relative">
                    <button 
                      onClick={(e) => { e.stopPropagation(); setExpandedId(null); }}
                      className="absolute top-2 right-4 text-slate-500 hover:text-white text-xs"
                    >
                      [CLOSE]
                    </button>
                    
                    {/* Left Column */}
                    <div className="flex flex-col gap-6">
                      
                      {/* Casualties */}
                      <div>
                        <h4 className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-800 pb-1">Casualties Extrapolated</h4>
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-slate-900 border border-slate-800 p-2 text-center rounded">
                            <div className="text-[10px] text-slate-500 mb-1">AGGRESSOR</div>
                            <div className="text-red-400 font-bold">{formatNumber(conflict.casualties.side_a)}</div>
                          </div>
                          <div className="bg-slate-900 border border-slate-800 p-2 text-center rounded">
                            <div className="text-[10px] text-slate-500 mb-1">DEFENDER</div>
                            <div className="text-blue-400 font-bold">{formatNumber(conflict.casualties.side_b)}</div>
                          </div>
                          <div className="bg-slate-900 border border-slate-800 p-2 text-center rounded">
                            <div className="text-[10px] text-slate-500 mb-1">CIVILIAN</div>
                            <div className="text-amber-500 font-bold">{formatNumber(conflict.casualties.civilian)}</div>
                          </div>
                        </div>
                      </div>

                      {/* Decisive Weapons Systems */}
                      <div>
                        <h4 className="text-[10px] text-cyan-500/70 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full"></span> Key Weapons
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {conflict.weapons_systems_decisive.map((w, i) => (
                            <span key={i} className="text-xs bg-slate-800 text-cyan-100 px-2 py-1 rounded-sm border border-slate-700">
                              {w}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Strategic Mistakes */}
                      <div>
                        <h4 className="text-[10px] text-red-500/70 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Strategic Failures
                        </h4>
                        <ul className="text-xs text-slate-400 space-y-1.5 pl-4 list-disc marker:text-red-900">
                          {conflict.strategic_mistakes.map((m, i) => (
                            <li key={i}>{m}</li>
                          ))}
                        </ul>
                      </div>

                    </div>

                    {/* Right Column */}
                    <div className="flex flex-col gap-6">

                      {/* Turning Points */}
                      <div>
                        <h4 className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 border-b border-slate-800 pb-1">Turning Points</h4>
                        <div className="flex flex-col gap-3 relative before:absolute before:left-1 before:top-2 before:bottom-2 before:w-px before:bg-slate-800">
                          {conflict.turning_points.map((tp, i) => (
                            <div key={i} className="flex gap-3 relative z-10">
                              <div className="w-2 h-2 rounded-full mt-1.5 border border-slate-500 bg-slate-950 flex-shrink-0" />
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-300">{tp.date}: <span className="text-white">{tp.event}</span></span>
                                <span className="text-[11px] text-slate-400 mt-1">{tp.significance}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Key Lessons */}
                      <div>
                        <h4 className="text-[10px] text-amber-500/70 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span> Doctrine / Takeaways
                        </h4>
                        <ul className="text-xs text-slate-400 space-y-1.5">
                          {conflict.key_lessons.map((l, i) => (
                            <li key={i} className="flex gap-2 items-start"><span className="text-amber-700 mt-0.5">▸</span> <span>{l}</span></li>
                          ))}
                        </ul>
                      </div>
                      
                      {/* Parallels */}
                      <div>
                        <h4 className="text-[10px] text-purple-500/70 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span> Parallels to Current Geopolitics
                        </h4>
                        <ul className="text-xs text-slate-400 space-y-1.5 pb-2">
                          {conflict.parallels_to_current.map((p, i) => (
                            <li key={i} className="flex gap-2 items-start"><span className="text-purple-700 mt-0.5">⌖</span> <span>{p}</span></li>
                          ))}
                        </ul>
                      </div>

                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
