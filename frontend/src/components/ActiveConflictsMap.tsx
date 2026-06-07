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
    <div className="space-y-6 font-mono text-sm text-accent-breeze">
      {/* Summary Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-hairline/20 bg-canvas">
        <div className="text-center">
          <div className="text-accent-breeze text-xs uppercase">Active Conflicts</div>
          <div className="text-2xl font-normal">{conflicts.length}</div>
        </div>
        <div className="text-center">
          <div className="text-hostile text-xs uppercase">Mil Casualties</div>
          <div className="text-2xl font-normal">{totalMilitary.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="text-accent-sunset text-xs uppercase">Civ Casualties</div>
          <div className="text-2xl font-normal">{totalCivilian.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="text-ink text-xs uppercase">Displaced Persons</div>
          <div className="text-2xl font-normal">{(totalDisplaced / 1000000).toFixed(1)}M</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2">
        {['all', 'high', 'medium', 'low'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f as any)}
            className={`px-3 py-1 border border-hairline/30 transition-colors uppercase text-xs ${ filter === f ? 'bg-accent-breeze text-[#0a0a0a]' : 'hover:bg-accent-breeze/10' }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Conflict List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredConflicts.map(conflict => (
          <div key={conflict.id} className="p-4 border border-hairline/20 bg-canvas/50 relative overflow-hidden group">
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${ conflict.intensity === 'high' ? 'bg-hostile animate-pulse' : conflict.intensity === 'medium' ? 'bg-accent-sunset' : 'bg-accent-breeze' }`} />
            
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-normal text-ink uppercase tracking-wider">{conflict.name}</h3>
                <div className="text-xs text-body-mid">COMMENCED: {conflict.start_year} ({new Date().getFullYear() - conflict.start_year} YEARS)</div>
              </div>
              <div className={`px-2 py-0.5 text-[10px] uppercase font-normal ${ conflict.intensity === 'high' ? 'text-hostile' : conflict.intensity === 'medium' ? 'text-accent-sunset' : 'text-accent-breeze' }`}>
                {conflict.intensity} Intensity
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="space-y-1">
                <div className="text-[10px] text-body-mid uppercase">CASUALTIES (EST)</div>
                <div className="flex justify-between text-xs">
                  <span className="text-hostile">MILITARY:</span>
                  <span>{conflict.casualties_est.military.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-accent-sunset">CIVILIAN:</span>
                  <span>{conflict.casualties_est.civilian.toLocaleString()}</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] text-body-mid uppercase">DISPLACEMENT</div>
                <div className="text-lg font-normal">{(conflict.displaced / 1000000).toFixed(2)}M</div>
                <div className="text-[10px] text-body-mid uppercase">AREA: {conflict.territory_affected_km2.toLocaleString()} KM²</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] text-body-mid uppercase">BELLIGERENTS & BACKERS</div>
              <div className="flex flex-wrap gap-2">
                {conflict.parties.map((p, idx) => (
                  <div key={idx} className="flex items-center gap-1 bg-accent-breeze/5 px-2 py-1 border border-hairline/10 rounded">
                    <span className="text-ink text-xs">{p.name}</span>
                    {p.backers.length > 0 && (
                      <span className="text-[10px] text-accent-breeze">← {p.backers.join(', ')}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-hairline/10 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-body-mid italic">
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
