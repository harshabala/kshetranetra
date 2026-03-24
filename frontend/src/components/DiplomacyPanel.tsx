'use client'

import React, { useState, useMemo } from 'react';

export interface DiplomaticEvent {
  date: string;
  event: string;
  impact: 'positive' | 'negative' | 'neutral';
}

export interface Relationship {
  country_a: string;
  country_b: string;
  relationship: 'allied' | 'friendly' | 'neutral' | 'rival' | 'hostile' | 'at_war';
  treaties: string[];
  trade_volume_usd_billions: number;
  diplomatic_channels: 'open' | 'limited' | 'frozen' | 'severed';
  recent_events: DiplomaticEvent[];
}

interface Props {
  relations: Relationship[];
}

const REL_COLORS = {
  allied: 'text-green-400 bg-green-950/30 border-green-800',
  friendly: 'text-cyan-400 bg-cyan-950/30 border-cyan-800',
  neutral: 'text-slate-400 bg-slate-800/30 border-slate-700',
  rival: 'text-amber-400 bg-amber-950/30 border-amber-800',
  hostile: 'text-red-400 bg-red-950/30 border-red-800',
  at_war: 'text-red-500 bg-red-950/50 border-red-600 animate-pulse font-black',
};

const STATUS_COLORS = {
  open: 'bg-green-500',
  limited: 'bg-yellow-500',
  frozen: 'bg-orange-500',
  severed: 'bg-red-500',
};

export const DiplomacyPanel: React.FC<Props> = ({ relations }) => {
  const [selection, setSelection] = useState({ a: 'USA', b: 'CHN' });

  const countries = useMemo(() => {
    const set = new Set<string>();
    relations.forEach(r => {
      set.add(r.country_a);
      set.add(r.country_b);
    });
    return Array.from(set).sort();
  }, [relations]);

  const activeRelation = useMemo(() => {
    return relations.find(r => 
      (r.country_a === selection.a && r.country_b === selection.b) ||
      (r.country_a === selection.b && r.country_b === selection.a)
    );
  }, [relations, selection]);

  return (
    <div className="flex flex-col h-full w-full bg-[#0A0A0F] text-slate-300 font-mono border border-slate-800 rounded-lg overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none opacity-5 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />

      {/* Header Selector */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-4">
          <CountrySelect 
            value={selection.a} 
            onChange={(val) => setSelection(s => ({ ...s, a: val }))} 
            options={countries.filter(c => c !== selection.b)} 
          />
          <span className="text-slate-600 text-xs">↔</span>
          <CountrySelect 
            value={selection.b} 
            onChange={(val) => setSelection(s => ({ ...s, b: val }))} 
            options={countries.filter(c => c !== selection.a)} 
          />
        </div>
        <div className="text-[10px] tracking-widest text-slate-500 font-bold uppercase">Bilateral Strategic Analysis</div>
      </div>

      <div className="flex flex-1 overflow-hidden z-10">
        {/* Detail Panel */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {activeRelation ? (
            <div className="animate-in fade-in duration-500">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-white italic">{activeRelation.country_a}</span>
                  <span className="text-slate-700 font-bold">vs</span>
                  <span className="text-2xl font-black text-white italic">{activeRelation.country_b}</span>
                </div>
                <div className={`px-4 py-1 rounded text-xs uppercase tracking-widest border ${REL_COLORS[activeRelation.relationship]}`}>
                  {activeRelation.relationship.replace('_', ' ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-6">
                  {/* Trade Volume */}
                  <div className="p-4 bg-slate-900/30 border border-slate-800 rounded">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-[10px] text-slate-500 uppercase font-bold">Trade Volume (Annual)</span>
                      <span className="text-xs font-black text-white">${activeRelation.trade_volume_usd_billions}B</span>
                    </div>
                    <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-cyan-500 opacity-60 transition-all duration-1000" 
                        style={{ width: `${Math.min(100, activeRelation.trade_volume_usd_billions / 10)}%` }}
                      />
                    </div>
                  </div>

                  {/* Diplomatic Status */}
                  <div className="p-4 bg-slate-900/30 border border-slate-800 rounded flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Diplomatic Channels</span>
                      <span className="text-xs font-bold text-slate-300 uppercase">{activeRelation.diplomatic_channels}</span>
                    </div>
                    <div className="flex gap-1.5">
                      {['severed', 'frozen', 'limited', 'open'].map(s => (
                        <div 
                          key={s} 
                          className={`w-3 h-3 rounded-full border transition-all ${activeRelation.diplomatic_channels === s ? STATUS_COLORS[s as keyof typeof STATUS_COLORS] + ' shadow-[0_0_8px_currentColor]' : 'bg-slate-900 border-slate-800'}`} 
                        />
                      ))}
                    </div>
                  </div>

                  {/* Treaties */}
                  <div>
                    <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-3">Active Treaties & Frameworks</h3>
                    <div className="flex flex-wrap gap-2">
                      {activeRelation.treaties.map((t, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px] text-slate-400">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Events Timeline */}
                <div>
                  <h3 className="text-[10px] text-slate-500 uppercase font-bold mb-4">Recent Diplomatic Pulse</h3>
                  <div className="space-y-4 relative pl-4 border-l border-slate-800">
                    {activeRelation.recent_events.map((ev, i) => (
                      <div key={i} className="relative mb-4 group">
                        <div className={`absolute -left-[22px] top-1.5 w-3 h-3 rounded-full border-2 border-[#0A0A0F] ${ev.impact === 'positive' ? 'bg-green-500Shadow-[0_0_5px_#22c55e]' : ev.impact === 'negative' ? 'bg-red-500 shadow-[0_0_5px_#ef4444]' : 'bg-slate-600'}`} />
                        <div className="text-[10px] font-bold text-slate-600">{ev.date}</div>
                        <div className="text-[11px] text-slate-300 group-hover:text-white transition-colors">{ev.event}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-700 italic text-xs uppercase tracking-widest">
              Select country pair for analysis
            </div>
          )}
        </div>

        {/* Global Grid View */}
        <div className="w-48 border-l border-slate-800 bg-slate-900/10 p-4 overflow-y-auto">
          <h3 className="text-[9px] text-slate-600 uppercase font-bold mb-4 tracking-tighter">Global Matrix</h3>
          <div className="grid grid-cols-5 gap-2">
            {relations.map((r, i) => {
              const colorClass = 
                r.relationship === 'allied' ? 'bg-green-500' :
                r.relationship === 'friendly' ? 'bg-cyan-500' :
                r.relationship === 'rival' ? 'bg-amber-500' :
                r.relationship === 'hostile' || r.relationship === 'at_war' ? 'bg-red-500' :
                'bg-slate-500';

              return (
                <div 
                  key={i}
                  title={`${r.country_a} - ${r.country_b}: ${r.relationship}`}
                  onClick={() => setSelection({ a: r.country_a, b: r.country_b })}
                  className={`w-full aspect-square rounded-sm cursor-pointer hover:scale-110 transition-transform ${colorClass} opacity-30 ${activeRelation?.country_a === r.country_a && activeRelation?.country_b === r.country_b ? 'opacity-100 ring-1 ring-white' : ''}`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const CountrySelect: React.FC<{ value: string; onChange: (v: string) => void; options: string[] }> = ({ value, onChange, options }) => (
  <select 
    value={value} 
    onChange={(e) => onChange(e.target.value)}
    className="bg-slate-950 border border-slate-800 text-xs font-bold text-white px-2 py-1 rounded outline-none focus:border-red-500 transition-colors"
  >
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
);
