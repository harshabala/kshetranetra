'use client'

import React, { useState } from 'react';

interface Division {
  name: string;
  type: string;
  strength: number;
  equipment: string[];
  status: 'combat_ready' | 'engaged' | 'reserves' | 'retreating' | 'destroyed';
}

interface Corps {
  name: string;
  commander: string;
  divisions: Division[];
}

interface OrbatData {
  side: string;
  corps: Corps[];
}

interface Props {
  orbat: OrbatData;
}

const STATUS_COLORS: Record<string, string> = {
  combat_ready: 'text-green-400 border-green-800',
  engaged: 'text-amber-400 border-amber-800',
  reserves: 'text-blue-400 border-blue-800',
  retreating: 'text-yellow-400 border-yellow-800',
  destroyed: 'text-red-500 border-red-800 line-through opacity-50'
};

const TYPE_SYMBOLS: Record<string, string> = {
  Infantry: '╳',
  Armor: '⬮',
  Artillery: '●',
  'Mech Infantry': '╳⬮',
  Airborne: '⌒',
  'Mountain': '▲',
  'Special Forces': '⚡',
  'Air Defense': '◎'
};

export const OrderOfBattle: React.FC<Props> = ({ orbat }) => {
  const [expandedCorps, setExpandedCorps] = useState<Set<string>>(new Set());
  const [expandedDivs, setExpandedDivs] = useState<Set<string>>(new Set());

  const totalDivisions = orbat.corps.reduce((a, c) => a + c.divisions.length, 0);
  const avgStrength = orbat.corps.reduce((a, c) => a + c.divisions.reduce((b, d) => b + d.strength, 0), 0) / totalDivisions;
  const combatReady = orbat.corps.reduce((a, c) => a + c.divisions.filter(d => d.status === 'combat_ready').length, 0);

  const toggleCorps = (name: string) => {
    setExpandedCorps(prev => { const n = new Set(prev); n.has(name) ? n.delete(name) : n.add(name); return n; });
  };
  const toggleDiv = (key: string) => {
    setExpandedDivs(prev => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n; });
  };

  return (
    <div className="w-full bg-[#0A0A0F] text-slate-300 font-mono border border-slate-800 rounded-lg overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-800">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-[9px] text-slate-600 font-black uppercase tracking-widest">Order of Battle</span>
            <h2 className="text-xl font-black text-white uppercase tracking-tight">{orbat.side}</h2>
          </div>
          <div className="flex gap-6">
            <div className="flex flex-col text-right">
              <span className="text-[8px] text-slate-600 font-bold uppercase">Formations</span>
              <span className="text-lg font-black text-white">{totalDivisions}</span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[8px] text-slate-600 font-bold uppercase">Avg Strength</span>
              <span className={`text-lg font-black ${avgStrength > 70 ? 'text-green-400' : 'text-amber-400'}`}>{avgStrength.toFixed(0)}%</span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[8px] text-slate-600 font-bold uppercase">Combat Ready</span>
              <span className="text-lg font-black text-green-400">{combatReady}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ORBAT Tree */}
      <div className="p-4 space-y-2">
        {orbat.corps.map((corps, ci) => {
          const isExpanded = expandedCorps.has(corps.name);
          return (
            <div key={ci} className="border border-slate-800 rounded overflow-hidden">
              <button
                onClick={() => toggleCorps(corps.name)}
                className="w-full p-3 flex items-center justify-between bg-slate-900/30 hover:bg-slate-900/60 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-7 border-2 border-slate-500 flex items-center justify-center text-[10px] font-bold text-slate-400">III</div>
                  <div>
                    <span className="text-sm font-black text-white uppercase">{corps.name}</span>
                    <span className="text-[9px] text-slate-500 block">CDR: {corps.commander}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[9px] text-slate-600 font-bold">{corps.divisions.length} DIV</span>
                  <span className="text-slate-600 text-xs">{isExpanded ? '▾' : '▸'}</span>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-slate-800">
                  {corps.divisions.map((div, di) => {
                    const divKey = `${corps.name}-${div.name}`;
                    const isDivExpanded = expandedDivs.has(divKey);
                    const symbol = TYPE_SYMBOLS[div.type] || '□';
                    return (
                      <div key={di} className="border-b border-slate-800/50 last:border-0">
                        <button
                          onClick={() => toggleDiv(divKey)}
                          className="w-full p-3 pl-12 flex items-center justify-between hover:bg-slate-900/30 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-6 border flex items-center justify-center text-[10px] font-bold ${STATUS_COLORS[div.status]}`}>
                              {symbol}
                            </div>
                            <div>
                              <span className={`text-xs font-bold uppercase ${STATUS_COLORS[div.status].split(' ')[0]}`}>{div.name}</span>
                              <span className="text-[8px] text-slate-600 block uppercase">{div.type}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="w-20">
                              <div className="flex justify-between text-[8px] text-slate-500 mb-0.5">
                                <span>STR</span><span>{div.strength}%</span>
                              </div>
                              <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
                                <div className={`h-full ${div.strength > 70 ? 'bg-green-500' : div.strength > 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                                  style={{ width: `${div.strength}%` }} />
                              </div>
                            </div>
                            <span className={`text-[8px] uppercase font-black px-1.5 py-0.5 border rounded ${STATUS_COLORS[div.status]}`}>
                              {div.status.replace('_', ' ')}
                            </span>
                            <span className="text-slate-700 text-xs">{isDivExpanded ? '▾' : '▸'}</span>
                          </div>
                        </button>
                        {isDivExpanded && (
                          <div className="pl-20 pr-4 pb-3 flex flex-wrap gap-2">
                            {div.equipment.map((eq, ei) => (
                              <span key={ei} className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[9px] text-slate-400">{eq}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
