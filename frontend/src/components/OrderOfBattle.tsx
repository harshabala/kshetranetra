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
  combat_ready: 'text-accent-breeze border-hairline',
  engaged: 'text-accent-sunset-soft border-hairline',
  reserves: 'text-accent-breeze border-blue-800',
  retreating: 'text-accent-sunset-soft border-yellow-800',
  destroyed: 'text-hostile border-hairline line-through opacity-50'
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
    <div className="w-full bg-canvas text-body font-mono border border-hairline hud-panel">
      {/* Header */}
      <div className="p-4 bg-canvas-soft border-b border-hairline">
        <div className="flex justify-between items-end">
          <div>
            <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Order of Battle</span>
            <h2 className="text-xl font-normal text-ink uppercase tracking-tight">{orbat.side}</h2>
          </div>
          <div className="flex gap-6">
            <div className="flex flex-col text-right">
              <span className="text-[11px] text-body-mid font-normal uppercase">Formations</span>
              <span className="text-lg font-normal text-ink">{totalDivisions}</span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[11px] text-body-mid font-normal uppercase">Avg Strength</span>
              <span className={`text-lg font-normal ${avgStrength > 70 ? 'text-accent-breeze' : 'text-accent-sunset-soft'}`}>{avgStrength.toFixed(0)}%</span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text-[11px] text-body-mid font-normal uppercase">Combat Ready</span>
              <span className="text-lg font-normal text-accent-breeze">{combatReady}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ORBAT Tree */}
      <div className="p-4 space-y-2">
        {orbat.corps.map((corps, ci) => {
          const isExpanded = expandedCorps.has(corps.name);
          return (
            <div key={ci} className="border border-hairline hud-panel">
              <button
                onClick={() => toggleCorps(corps.name)}
                className="w-full p-3 flex items-center justify-between bg-canvas-soft hover:bg-canvas-card/60 transition-colors text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-7 border-2 border-slate-500 flex items-center justify-center text-[11px] font-normal text-body">III</div>
                  <div>
                    <span className="text-sm font-normal text-ink uppercase">{corps.name}</span>
                    <span className="text-[11px] text-body-mid block">CDR: {corps.commander}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-[11px] text-body-mid font-normal">{corps.divisions.length} DIV</span>
                  <span className="text-body-mid text-xs">{isExpanded ? '▾' : '▸'}</span>
                </div>
              </button>

              {isExpanded && (
                <div className="border-t border-hairline">
                  {corps.divisions.map((div, di) => {
                    const divKey = `${corps.name}-${div.name}`;
                    const isDivExpanded = expandedDivs.has(divKey);
                    const symbol = TYPE_SYMBOLS[div.type] || '□';
                    return (
                      <div key={di} className="border-b border-hairline/50 last:border-0">
                        <button
                          onClick={() => toggleDiv(divKey)}
                          className="w-full p-3 pl-12 flex items-center justify-between hover:bg-canvas-soft transition-colors text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-6 border flex items-center justify-center text-[11px] font-normal ${STATUS_COLORS[div.status]}`}>
                              {symbol}
                            </div>
                            <div>
                              <span className={`text-xs font-normal uppercase ${STATUS_COLORS[div.status].split(' ')[0]}`}>{div.name}</span>
                              <span className="text-[11px] text-body-mid block uppercase">{div.type}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="w-20">
                              <div className="flex justify-between text-[11px] text-body-mid mb-0.5">
                                <span>STR</span><span>{div.strength}%</span>
                              </div>
                              <div className="h-1 bg-canvas-card overflow-hidden">
                                <div className={`h-full ${div.strength > 70 ? 'bg-accent-breeze' : div.strength > 40 ? 'bg-amber-500' : 'bg-hostile'}`}
                                  style={{ width: `${div.strength}%` }} />
                              </div>
                            </div>
                            <span className={`text-[11px] uppercase font-normal px-1.5 py-0.5 border ${STATUS_COLORS[div.status]}`}>
                              {div.status.replace('_', ' ')}
                            </span>
                            <span className="text-slate-700 text-xs">{isDivExpanded ? '▾' : '▸'}</span>
                          </div>
                        </button>
                        {isDivExpanded && (
                          <div className="pl-20 pr-4 pb-3 flex flex-wrap gap-2">
                            {div.equipment.map((eq, ei) => (
                              <span key={ei} className="px-2 py-0.5 bg-canvas-card border border-hairline text-[11px] text-body">{eq}</span>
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
