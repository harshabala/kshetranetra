'use client';

import React, { useState } from 'react';

interface Party {
  name: string;
  type: string;
  backers: string[];
}

interface Conflict {
  id: string;
  name: string;
  start_year: number;
  parties: Party[];
  casualties_est: { military: number; civilian: number };
  displaced: number;
  territory_affected_km2: number;
  intensity: 'low' | 'medium' | 'high';
  international_involvement: string[];
}

interface Props {
  conflicts: Conflict[];
}

const ActiveConflictsMap: React.FC<Props> = ({ conflicts }) => {
  const [filter, setFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const filteredConflicts = conflicts
    .filter(c => filter === 'all' || c.intensity === filter)
    .sort((a, b) => {
      const priority = { high: 3, medium: 2, low: 1 };
      return priority[b.intensity] - priority[a.intensity];
    });

  const totalMilitary = conflicts.reduce((sum, c) => sum + c.casualties_est.military, 0);
  const totalCivilian = conflicts.reduce((sum, c) => sum + c.casualties_est.civilian, 0);
  const totalDisplaced = conflicts.reduce((sum, c) => sum + c.displaced, 0);

  return (
    <div className="space-y-6 font-mono text-sm text-[#00ff41]">
      {/* Summary Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-[#00ff41]/20 bg-[#0a0a0a]">
        <div className="text-center">
          <div className="text-[#00e5ff] text-xs uppercase">Active Conflicts</div>
          <div className="text-2xl font-bold">{conflicts.length}</div>
        </div>
        <div className="text-center">
          <div className="text-[#ff0040] text-xs uppercase">Mil Casualties</div>
          <div className="text-2xl font-bold">{totalMilitary.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="text-[#ffbf00] text-xs uppercase">Civ Casualties</div>
          <div className="text-2xl font-bold">{totalCivilian.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="text-white text-xs uppercase">Displaced Persons</div>
          <div className="text-2xl font-bold">{(totalDisplaced / 1000000).toFixed(1)}M</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {['all', 'high', 'medium', 'low'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f as any)}
            className={`px-3 py-1 border border-[#00ff41]/30 transition-colors uppercase text-xs ${
              filter === f ? 'bg-[#00ff41] text-[#0a0a0a]' : 'hover:bg-[#00ff41]/10'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Conflict List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredConflicts.map(conflict => (
          <div key={conflict.id} className="p-4 border border-[#00ff41]/20 bg-[#0a0a0a]/50 relative overflow-hidden group">
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${
              conflict.intensity === 'high' ? 'bg-[#ff0040] animate-pulse' : 
              conflict.intensity === 'medium' ? 'bg-[#ffbf00]' : 'bg-[#00e5ff]'
            }`} />
            
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-bold text-white uppercase tracking-wider">{conflict.name}</h3>
                <div className="text-xs text-white/50">COMMENCED: {conflict.start_year} ({new Date().getFullYear() - conflict.start_year} YEARS)</div>
              </div>
              <div className={`px-2 py-0.5 text-[10px] uppercase font-bold ${
                conflict.intensity === 'high' ? 'text-[#ff0040]' : 
                conflict.intensity === 'medium' ? 'text-[#ffbf00]' : 'text-[#00e5ff]'
              }`}>
                {conflict.intensity} Intensity
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="space-y-1">
                <div className="text-[10px] text-white/40 uppercase">CASUALTIES (EST)</div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#ff0040]">MILITARY:</span>
                  <span>{conflict.casualties_est.military.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#ffbf00]">CIVILIAN:</span>
                  <span>{conflict.casualties_est.civilian.toLocaleString()}</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] text-white/40 uppercase">DISPLACEMENT</div>
                <div className="text-lg font-bold">{(conflict.displaced / 1000000).toFixed(2)}M</div>
                <div className="text-[10px] text-white/40 uppercase">AREA: {conflict.territory_affected_km2.toLocaleString()} KM²</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-white/40 uppercase">BELLIGERENTS & BACKERS</div>
              <div className="flex flex-wrap gap-2">
                {conflict.parties.map((p, idx) => (
                  <div key={idx} className="flex items-center gap-1 bg-[#00ff41]/5 px-2 py-1 border border-[#00ff41]/10 rounded">
                    <span className="text-white text-xs">{p.name}</span>
                    {p.backers.length > 0 && (
                      <span className="text-[10px] text-[#00e5ff]">← {p.backers.join(', ')}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-[#00ff41]/10 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/30 italic">
              {conflict.international_involvement.map((inv, idx) => (
                <span key={idx}>// {inv}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ActiveConflictsMap;
