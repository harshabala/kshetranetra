'use client'

import React, { useState, useMemo } from 'react';

interface LogEntry {
  timestamp: string; turn: number;
  type: 'ORDER' | 'EXECUTION' | 'RESULT' | 'INTEL' | 'ADJUDICATION';
  actor: string; description: string;
  dice_roll?: number; modifier?: number; outcome?: string;
}

interface Props { entries: LogEntry[]; }

const TYPE_STYLES: Record<string, { icon: string; color: string; bg: string; border: string }> = {
  ORDER: { icon: '📋', color: 'text-accent-breeze', bg: 'bg-canvas-soft/20', border: 'border-blue-800/50' },
  EXECUTION: { icon: '⚡', color: 'text-accent-sunset-soft', bg: 'bg-canvas-soft', border: 'border-hairline/50' },
  RESULT: { icon: '🎯', color: 'text-accent-breeze', bg: 'bg-canvas-soft', border: 'border-hairline/50' },
  INTEL: { icon: '📡', color: 'text-accent-breeze', bg: 'bg-cyan-950/20', border: 'border-cyan-800/50' },
  ADJUDICATION: { icon: '⚖️', color: 'text-purple-400', bg: 'bg-purple-950/20', border: 'border-purple-800/50' },
};

const DiceFace: React.FC<{ value: number }> = ({ value }) => {
  const dots: [number, number][] = [];
  if ([1, 3, 5].includes(value)) dots.push([15, 15]);
  if (value >= 2) { dots.push([6, 6]); dots.push([24, 24]); }
  if (value >= 4) { dots.push([24, 6]); dots.push([6, 24]); }
  if (value === 6) { dots.push([6, 15]); dots.push([24, 15]); }

  return (
    <svg width="30" height="30" viewBox="0 0 30 30">
      <rect x="1" y="1" width="28" height="28" rx="3" fill="#0f172a" stroke="#334155" strokeWidth="1" />
      {dots.map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="3" fill="#e2e8f0" />
      ))}
    </svg>
  );
};

export const WargameLog: React.FC<Props> = ({ entries }) => {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterTurn, setFilterTurn] = useState<string>('ALL');
  const [filterActor, setFilterActor] = useState<string>('ALL');

  const turns = useMemo(() => ['ALL', ...Array.from(new Set(entries.map(e => String(e.turn)))).sort((a, b) => +a - +b)], [entries]);
  const actors = useMemo(() => ['ALL', ...Array.from(new Set(entries.map(e => e.actor)))], [entries]);

  const filtered = entries.filter(e =>
    (filterType === 'ALL' || e.type === filterType) &&
    (filterTurn === 'ALL' || String(e.turn) === filterTurn) &&
    (filterActor === 'ALL' || e.actor === filterActor)
  );

  return (
    <div className="bg-canvas border border-hairline rounded-sm overflow-hidden font-mono">
      <div className="p-3 bg-canvas-soft border-b border-hairline flex items-center gap-3 flex-wrap">
        <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">Wargame Log</span>
        <div className="flex gap-1">
          {['ALL', ...Object.keys(TYPE_STYLES)].map(t => (
            <button key={t} onClick={() => setFilterType(t)}
              className={`px-2 py-1 text-[11px] font-normal uppercase border rounded ${filterType === t ? 'bg-canvas-soft border-cyan-700 text-accent-breeze' : 'border-hairline text-slate-700 hover:text-ink'}`}>{t}</button>
          ))}
        </div>
        <select value={filterTurn} onChange={e => setFilterTurn(e.target.value)}
          className="bg-slate-950 border border-hairline text-[11px] text-ink px-2 py-1 rounded">
          {turns.map(t => <option key={t} value={t}>{t === 'ALL' ? 'All Turns' : `Turn ${t}`}</option>)}
        </select>
        <select value={filterActor} onChange={e => setFilterActor(e.target.value)}
          className="bg-slate-950 border border-hairline text-[11px] text-ink px-2 py-1 rounded">
          {actors.map(a => <option key={a} value={a}>{a === 'ALL' ? 'All Actors' : a}</option>)}
        </select>
        <button className="ml-auto px-3 py-1 text-[11px] font-normal uppercase border border-hairline text-body rounded hover:text-ink">
          📄 Export Log
        </button>
      </div>

      <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-900">
        {filtered.map((entry, i) => {
          const style = TYPE_STYLES[entry.type];
          const isFailResult = entry.type === 'RESULT' && entry.outcome && entry.outcome.toLowerCase().includes('fail');
          return (
            <div key={i} className={`p-3 ${style.bg} border-l-2 ${isFailResult ? 'border-l-red-600' : style.border}`}>
              <div className="flex items-start gap-3">
                <span className="text-sm shrink-0">{style.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[11px] font-normal uppercase ${style.color}`}>{entry.type}</span>
                    <span className="text-[11px] text-slate-700">Turn {entry.turn}</span>
                    <span className="text-[11px] text-slate-700">{entry.timestamp}</span>
                    <span className="text-[11px] text-body-mid font-normal ml-auto">{entry.actor}</span>
                  </div>
                  <p className="text-[11px] text-body">{entry.description}</p>
                  {entry.type === 'RESULT' && entry.dice_roll !== undefined && (
                    <div className="flex items-center gap-2 mt-2">
                      <DiceFace value={Math.min(6, Math.max(1, entry.dice_roll))} />
                      <span className="text-[11px] text-body-mid">Roll: <b className="text-ink">{entry.dice_roll}</b></span>
                      {entry.modifier !== undefined && <span className="text-[11px] text-body-mid">+ Modifier: <b className="text-accent-sunset-soft">{entry.modifier}</b></span>}
                      <span className="text-[11px] text-body-mid">= <b className="text-ink">{(entry.dice_roll || 0) + (entry.modifier || 0)}</b></span>
                      {entry.outcome && <span className={`text-[11px] font-normal uppercase px-1.5 py-0.5 rounded border ${ isFailResult ? 'text-hostile border-hairline bg-canvas-soft' : 'text-accent-breeze border-hairline bg-green-950/30' }`}>{entry.outcome}</span>}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <div className="p-6 text-center text-[11px] text-slate-700">No entries match filters</div>}
      </div>
    </div>
  );
};
