'use client'

import React, { useState, useMemo } from 'react';
import { colors } from '@/styles/hud-theme';

export interface CasualtyData {
  side_a: number;
  side_b: number;
  civilian: number;
}

export interface TurningPoint {
  event: string;
  date: string;
  significance: string;
}

export interface Conflict {
  id: string;
  name: string;
  year_start: number;
  year_end: number;
  parties: Array<{ name: string; role: string }>;
  theater: string;
  terrain: string;
  outcome: string;
  duration_days: number;
  casualties: CasualtyData;
  key_lessons: string[];
  turning_points: TurningPoint[];
  weapons_systems_decisive: string[];
  strategic_mistakes: string[];
  parallels_to_current: string[];
}

interface Props {
  conflicts: Conflict[];
}

const getDecadeColor = (year: number) => {
  if (year < 1970) return '#9966FF'; // 60s
  if (year < 1980) return '#FFCC00'; // 70s
  if (year < 1990) return '#0088FF'; // 80s
  if (year < 2000) return '#00FFCC'; // 90s
  if (year < 2010) return '#00FF88'; // 2000s
  if (year < 2020) return '#FF6600'; // 2010s
  return '#FF0044'; // 2020s
};

export const ConflictTimeline: React.FC<Props> = ({ conflicts }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    theater: 'ALL',
    terrain: 'ALL',
  });

  const theaters = useMemo(() => ['ALL', ...Array.from(new Set(conflicts.map(c => c.theater)))], [conflicts]);
  const terrains = useMemo(() => ['ALL', ...Array.from(new Set(conflicts.map(c => c.terrain)))], [conflicts]);

  const filteredConflicts = conflicts
    .filter(c => (filters.theater === 'ALL' || c.theater === filters.theater))
    .filter(c => (filters.terrain === 'ALL' || c.terrain === filters.terrain))
    .sort((a, b) => b.year_start - a.year_start);

  const selectedConflict = conflicts.find(c => c.id === selectedId);

  return (
    <div className="flex flex-col h-full w-full bg-[#0A0A0F] text-slate-300 font-mono relative overflow-hidden border border-slate-800 rounded-lg shadow-2xl">
      {/* HUD Scanlines Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-5 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />
      
      {/* Header / Filters */}
      <div className="flex flex-wrap items-center justify-between p-4 bg-slate-900/50 border-b border-slate-800 gap-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <h2 className="text-sm font-bold tracking-widest uppercase text-slate-400">Tactical Historical Log</h2>
        </div>
        
        <div className="flex gap-4 text-xs">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 uppercase">Theater</span>
            <select 
              className="bg-slate-950 border border-slate-700 px-2 py-1 rounded outline-none focus:border-red-500 transition-colors"
              value={filters.theater}
              onChange={(e) => setFilters(f => ({ ...f, theater: e.target.value }))}
            >
              {theaters.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-slate-500 uppercase">Terrain</span>
            <select 
              className="bg-slate-950 border border-slate-700 px-2 py-1 rounded outline-none focus:border-red-500 transition-colors"
              value={filters.terrain}
              onChange={(e) => setFilters(f => ({ ...f, terrain: e.target.value }))}
            >
              {terrains.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Timeline List */}
        <div className="w-1/3 border-r border-slate-800 overflow-y-auto scrollbar-hide p-4 space-y-4">
          {filteredConflicts.map((c) => {
            const isActive = selectedId === c.id;
            const markerColor = getDecadeColor(c.year_start);
            
            return (
              <div 
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`
                  relative pl-6 py-3 cursor-pointer transition-all duration-300 group
                  ${isActive ? 'bg-slate-800/40 border-l-2' : 'hover:bg-slate-800/20 border-l border-slate-700'}
                `}
                style={{ borderLeftColor: isActive ? markerColor : 'transparent' }}
              >
                {/* Year Marker */}
                <div 
                  className="absolute left-[-5px] top-1/2 -translate-y-1/2 w-2 h-2 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.3)]"
                  style={{ backgroundColor: markerColor }}
                />
                
                <div className="text-[10px] font-bold" style={{ color: markerColor }}>{c.year_start}</div>
                <div className={`text-sm tracking-tight font-semibold uppercase transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'}`}>
                  {c.name}
                </div>
                <div className="text-[10px] text-slate-600 truncate">{c.theater}</div>
              </div>
            );
          })}
        </div>

        {/* Detail View */}
        <div className="flex-1 overflow-y-auto p-8 relative">
          {selectedConflict ? (
            <div className="space-y-8 animate-in fade-in duration-500">
              {/* Conflict Main Info */}
              <div className="relative border-b border-slate-800 pb-6">
                <div className="absolute top-0 right-0 text-slate-800 font-bold text-6xl select-none opacity-20">
                  {selectedConflict.year_start}
                </div>
                <h1 className="text-3xl font-black uppercase tracking-tighter text-white mb-2">
                  {selectedConflict.name}
                </h1>
                <div className="flex flex-wrap gap-4 text-xs">
                  <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700">Theater: {selectedConflict.theater}</span>
                  <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700">Terrain: {selectedConflict.terrain}</span>
                  <span className="px-2 py-1 bg-slate-800 rounded border border-slate-700">Duration: {selectedConflict.duration_days} Days</span>
                </div>
              </div>

              {/* Grid 2x2: Casualties & Outcome | Lessons & Mistakes */}
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  {/* Outcome */}
                  <div className="p-4 bg-slate-900/30 border border-slate-800 rounded">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Operational Outcome</h3>
                    <p className="text-sm text-friendly font-bold italic">"{selectedConflict.outcome}"</p>
                  </div>

                  {/* Casualties Gauge */}
                  <div className="p-4 bg-slate-900/30 border border-slate-800 rounded">
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-4">Casualty Matrix</h3>
                    <div className="space-y-3">
                      <CasualtyBar label="Coalition/Aggressor" value={selectedConflict.casualties.side_a} color="text-info" />
                      <CasualtyBar label="Defender/Side B" value={selectedConflict.casualties.side_b} color="text-hostile" />
                      <CasualtyBar label="Non-Combatant" value={selectedConflict.casualties.civilian} color="text-slate-400" />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Strategic Lessons */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                      <span className="w-1 h-3 bg-blue-500" /> Key Lessons
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-400 list-disc pl-4">
                      {selectedConflict.key_lessons.map((l, i) => <li key={i}>{l}</li>)}
                    </ul>
                  </div>
                  
                  {/* Strategic Mistakes */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-2">
                      <span className="w-1 h-3 bg-red-500" /> Strategic Miscalculations
                    </h3>
                    <ul className="space-y-2 text-xs text-red-400/70 list-disc pl-4 italic">
                      {selectedConflict.strategic_mistakes.map((m, i) => <li key={i}>{m}</li>)}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Turning Points Timeline */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-500 uppercase">Kinetic Turning Points</h3>
                <div className="space-y-4">
                  {selectedConflict.turning_points.map((tp, i) => (
                    <div key={i} className="flex gap-4 p-4 bg-slate-800/40 border border-slate-700 rounded relative group">
                      <div className="text-[10px] font-bold text-highlight w-20 pt-1">{tp.date}</div>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-slate-200 uppercase">{tp.event}</div>
                        <div className="text-[11px] text-slate-500 mt-1">{tp.significance}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Decisive Weapons */}
              <div className="pt-4 border-t border-slate-800">
                <h3 className="text-xs font-bold text-slate-500 uppercase mb-4">Decisive Weapons Systems</h3>
                <div className="flex flex-wrap gap-2">
                  {selectedConflict.weapons_systems_decisive.map((w, i) => (
                    <span key={i} className="px-3 py-1 bg-red-950/20 text-red-500 border border-red-900/50 rounded-full text-[10px] font-bold tracking-widest uppercase hover:bg-red-500 hover:text-black transition-all cursor-crosshair">
                      {w}
                    </span>
                  ))}
                </div>
              </div>

              {/* Modern Parallels */}
              <div className="p-4 bg-blue-900/10 border border-blue-900/30 rounded">
                <h3 className="text-[10px] font-bold text-blue-500 uppercase mb-2">Modern Strategic Parallels</h3>
                <div className="flex flex-col gap-1">
                  {selectedConflict.parallels_to_current.map((p, i) => (
                    <div key={i} className="text-xs text-blue-300/80 flex items-center gap-2">
                      <span className="text-blue-500">»</span> {p}
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-600 italic animate-pulse">
              Select an engagement from the tactical log to view intelligence...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CasualtyBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-[10px] uppercase tracking-tight font-bold">
      <span className="text-slate-500">{label}</span>
      <span className={color}>{value.toLocaleString()}</span>
    </div>
    <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
      <div 
        className={`h-full opacity-60 ${color.replace('text-', 'bg-')}`}
        style={{ width: `${Math.min(100, Math.log10(value + 1) * 20)}%` }} // Logarithmic scale for better viz
      />
    </div>
  </div>
);
