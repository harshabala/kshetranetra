'use client';

import React, { useState } from 'react';

type BaseType = 'air_base' | 'naval_base' | 'army_base' | 'joint' | 'missile';
type BaseStatus = 'operational' | 'reduced' | 'under_construction';

interface BaseDetails {
  name: string;
  country_code: string;
  lat: number;
  lng: number;
  type: BaseType;
  units: string[];
  capacity: string;
  status: BaseStatus;
}

interface MilitaryBaseCardProps {
  base: BaseDetails;
}

const BASE_ICONS: Record<BaseType, string> = {
  air_base: '✈',
  naval_base: '⚓',
  army_base: '🔫',
  joint: '★',
  missile: '↑',
};

const STATUS_CONFIG: Record<BaseStatus, { text: string; color: string; bg: string; border: string }> = {
  operational: { text: 'OPERATIONAL', color: 'text-green-400', bg: 'bg-green-500', border: 'border-green-500/30' },
  reduced: { text: 'REDUCED CAP', color: 'text-amber-400', bg: 'bg-amber-500', border: 'border-amber-500/30' },
  under_construction: { text: 'IN DEV / CONST', color: 'text-cyan-400', bg: 'bg-cyan-500', border: 'border-cyan-500/30' },
};

export default function MilitaryBaseCard({ base }: MilitaryBaseCardProps) {
  const [expanded, setExpanded] = useState(false);
  const statusCfg = STATUS_CONFIG[base.status];

  return (
    <div className="flex flex-col w-full max-w-sm bg-slate-950/95 border border-white/10 font-mono text-slate-300 shadow-2xl overflow-hidden backdrop-blur-md">
      {/* Header Profile */}
      <div className="p-3 border-b border-white/10 flex justify-between items-start bg-black/60 relative overflow-hidden">
        {/* Decorative corner accents */}
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/20 opacity-50 pointer-events-none" />
        
        <div className="flex gap-4 w-full z-10 relative">
          {/* Base Type Icon */}
          <div className="w-12 h-12 border border-white/20 bg-slate-900 flex items-center justify-center text-2xl shrink-0 shadow-[inset_0_0_10px_rgba(255,255,255,0.05)] text-white/80">
            {BASE_ICONS[base.type]}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] px-1.5 py-0.5 bg-white/10 border border-white/20 text-white rounded font-bold leading-none shadow-sm">
                {base.country_code}
              </span>
              <span className="text-[10px] text-cyan-500 uppercase tracking-widest leading-none font-bold">
                {base.type.replace('_', ' ')}
              </span>
            </div>
            <h3 className="text-white font-bold text-sm leading-tight uppercase tracking-wide truncate w-full" title={base.name}>
              {base.name}
            </h3>
          </div>
        </div>
      </div>

      {/* Core Summary */}
      <div className="p-4 bg-black/30 flex flex-col gap-4">
        {/* Status Indicator & Targeting Info */}
        <div className="flex justify-between items-center text-xs">
          <div className={`px-2 py-1 border rounded-sm flex items-center gap-2 bg-black/80 ${statusCfg.color} ${statusCfg.border}`}>
            <span className={`w-2 h-2 rounded-full ${statusCfg.bg} shadow-[0_0_5px_currentColor] animate-pulse`} />
            <span className="font-bold tracking-widest text-[10px]">{statusCfg.text}</span>
          </div>
          <div className="text-white/40 tracking-widest text-[10px] flex items-center gap-1 border border-white/5 px-2 py-1 bg-white/5 rounded-sm">
            <svg className="w-3 h-3 text-cyan-500/50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            {Math.abs(base.lat).toFixed(3)}°{base.lat >= 0 ? 'N' : 'S'} {Math.abs(base.lng).toFixed(3)}°{base.lng >= 0 ? 'E' : 'W'}
          </div>
        </div>

        {/* Capacity Rating */}
        <div className="flex flex-col gap-1.5">
          <div className="text-[10px] text-white/40 tracking-widest uppercase flex justify-between">
            <span>Logistical Capacity</span>
            <span>CAP</span>
          </div>
          <div className="text-xs text-cyan-400 font-bold bg-cyan-950/30 border border-cyan-900/50 p-2 rounded-sm tracking-wide">
            {base.capacity}
          </div>
        </div>
      </div>

      {/* Expandable Drilldown */}
      <div className={`transition-all duration-300 ease-in-out border-t border-white/5 bg-black/60 ${expanded ? 'max-h-64' : 'max-h-0'} overflow-y-auto scrollbar-thin scrollbar-thumb-white/10`}>
        <div className="p-4 flex flex-col gap-4">
          {/* Stationed Units Arrays */}
          <div>
            <div className="text-[10px] text-white/50 tracking-widest uppercase mb-3 flex items-center justify-between border-b border-white/5 pb-1">
              <span>Known Stationed Units</span>
              <span className="text-white/30 border border-white/10 bg-white/5 px-1 rounded">{base.units.length} ORG</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {base.units.length > 0 ? base.units.map((unit, idx) => (
                <span key={idx} className="text-[10px] border border-white/10 bg-white/5 hover:bg-white/10 transition-colors text-white/80 px-2 py-1 rounded-sm flex items-center gap-1 group">
                  <span className="text-cyan-500/50 group-hover:text-cyan-500">▶</span>
                  {unit}
                </span>
              )) : (
                <span className="text-xs text-white/30 italic p-2 border border-white/5 border-dashed w-full text-center list-none">
                  INTELLIGENCE VOID: NO KNOWN UNITS
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Trigger Toggle */}
      <button 
        onClick={() => setExpanded(!expanded)}
        className="w-full py-2 bg-black hover:bg-white/5 border-t border-white/10 text-[10px] text-white/40 tracking-widest uppercase flex items-center justify-center gap-2 transition-colors focus:outline-none focus:bg-white/10"
      >
        {expanded ? 'COLLAPSE INTELLIGENCE REPORT' : 'EXPAND INTELLIGENCE REPORT'}
        <svg 
          className={`w-3 h-3 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`} 
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </div>
  );
}
