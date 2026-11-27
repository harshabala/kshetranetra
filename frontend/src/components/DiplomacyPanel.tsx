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
  allied: 'text-accent-breeze bg-green-950/30 border-hairline',
  friendly: 'text-accent-breeze bg-cyan-950/30 border-cyan-800',
  neutral: 'text-body bg-slate-800/30 border-hairline',
  rival: 'text-accent-sunset-soft bg-amber-950/30 border-hairline',
  hostile: 'text-hostile bg-canvas-soft border-hairline',
  at_war: 'text-hostile bg-red-950/50 border-red-600 animate-pulse font-normal',
};

const STATUS_COLORS = {
  open: 'bg-accent-breeze',
  limited: 'bg-accent-sunset',
  frozen: 'bg-accent-sunset',
  severed: 'bg-hostile',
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
    <div className="flex flex-col h-full w-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none opacity-5 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]" />

      {/* Header Selector */}
      <div className="p-4 bg-canvas-soft border-b border-hairline flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-4">
          <CountrySelect 
            value={selection.a} 
            onChange={(val) => setSelection(s => ({ ...s, a: val }))} 
            options={countries.filter(c => c !== selection.b)} 
          />
          <span className="text-body-mid text-xs">↔</span>
          <CountrySelect 
            value={selection.b} 
            onChange={(val) => setSelection(s => ({ ...s, b: val }))} 
            options={countries.filter(c => c !== selection.a)} 
          />
        </div>
        <div className="text-[11px] tracking-caption-mono-sm text-body-mid font-normal uppercase">Bilateral Strategic Analysis</div>
      </div>

      <div className="flex flex-1 overflow-hidden z-10">
        {/* Detail Panel */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {activeRelation ? (
            <div className="animate-in fade-in duration-500">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-normal text-ink italic">{activeRelation.country_a}</span>
                  <span className="text-slate-700 font-normal">vs</span>
                  <span className="text-2xl font-normal text-ink italic">{activeRelation.country_b}</span>
                </div>
                <div className={`px-4 py-1 text-xs uppercase tracking-caption-mono-sm border ${REL_COLORS[activeRelation.relationship]}`}>
                  {activeRelation.relationship.replace('_', ' ')}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-6">
                  {/* Trade Volume */}
                  <div className="p-4 bg-canvas-soft border border-hairline rounded">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-[11px] text-body-mid uppercase font-normal">Trade Volume (Annual)</span>
                      <span className="text-xs font-normal text-ink">${activeRelation.trade_volume_usd_billions}B</span>
                    </div>
                    <div className="h-1.5 bg-slate-950 overflow-hidden">
                      <div 
                        className="h-full bg-accent-breeze opacity-60 transition-all duration-500" 
                        style={{ width: `${Math.min(100, activeRelation.trade_volume_usd_billions / 10)}%` }}
                      />
                    </div>
                  </div>

                  {/* Diplomatic Status */}
                  <div className="p-4 bg-canvas-soft border border-hairline rounded flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-body-mid uppercase font-normal block mb-1">Diplomatic Channels</span>
                      <span className="text-xs font-normal text-body uppercase">{activeRelation.diplomatic_channels}</span>
                    </div>
                    <div className="flex gap-1.5">
                      {['severed', 'frozen', 'limited', 'open'].map(s => (
                        <div 
                          key={s} 
                          className={`w-3 h-3 rounded-full border transition-all ${activeRelation.diplomatic_channels === s ? STATUS_COLORS[s as keyof typeof STATUS_COLORS] + '' : 'bg-canvas-card border-hairline'}`} 
                        />
                      ))}
                    </div>
                  </div>

                  {/* Treaties */}
                  <div>
                    <h3 className="text-[11px] text-body-mid uppercase font-normal mb-3">Active Treaties & Frameworks</h3>
                    <div className="flex flex-wrap gap-2">
                      {activeRelation.treaties.map((t, i) => (
                        <span key={i} className="px-2 py-0.5 bg-canvas-card border border-hairline rounded text-[11px] text-body">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Events Timeline */}
                <div>
                  <h3 className="text-[11px] text-body-mid uppercase font-normal mb-4">Recent Diplomatic Pulse</h3>
                  <div className="space-y-4 relative pl-4 border-l border-hairline">
                    {activeRelation.recent_events.map((ev, i) => (
                      <div key={i} className="relative mb-4 group">
                        <div className={`absolute -left-[22px] top-1.5 w-3 h-3 rounded-full border-2 border-canvas ${ev.impact === 'positive' ? 'bg-accent-breeze' : ev.impact === 'negative' ? 'bg-hostile' : 'bg-canvas-mid'}`} />
                        <div className="text-[11px] font-normal text-body-mid">{ev.date}</div>
                        <div className="text-[11px] text-body group-hover:text-ink transition-colors">{ev.event}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-700 italic text-xs uppercase tracking-caption-mono-sm">
              Select country pair for analysis
            </div>
          )}
        </div>

        {/* Global Grid View */}
        <div className="w-48 border-l border-hairline bg-canvas-card/10 p-4 overflow-y-auto">
          <h3 className="text-[11px] text-body-mid uppercase font-normal mb-4 tracking-tighter">Global Matrix</h3>
          <div className="grid grid-cols-5 gap-2">
            {relations.map((r, i) => {
              const colorClass = 
                r.relationship === 'allied' ? 'bg-accent-breeze' :
                r.relationship === 'friendly' ? 'bg-accent-breeze' :
                r.relationship === 'rival' ? 'bg-amber-500' :
                r.relationship === 'hostile' || r.relationship === 'at_war' ? 'bg-hostile' :
                'bg-slate-500';

              return (
                <div 
                  key={i}
                  role="button"
                  tabIndex={0}
                  aria-label={`${r.country_a} - ${r.country_b}: ${r.relationship}`}
                  title={`${r.country_a} - ${r.country_b}: ${r.relationship}`}
                  onClick={() => setSelection({ a: r.country_a, b: r.country_b })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelection({ a: r.country_a, b: r.country_b });
                    }
                  }}
                  className={`w-full aspect-square rounded-sm cursor-pointer hover:scale-110 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${colorClass} opacity-30 ${activeRelation?.country_a === r.country_a && activeRelation?.country_b === r.country_b ? 'opacity-100 ring-1 ring-white' : ''}`}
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
    aria-label="Select country for diplomatic relation"
    value={value} 
    onChange={(e) => onChange(e.target.value)}
    className="bg-slate-950 border border-hairline text-xs font-normal text-ink px-2 py-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-hostile transition-colors"
  >
    {options.map(o => <option key={o} value={o}>{o}</option>)}
  </select>
);
