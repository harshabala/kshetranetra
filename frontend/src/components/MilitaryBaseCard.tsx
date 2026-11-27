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
  operational: { text: 'OPERATIONAL', color: 'text-accent-breeze', bg: 'bg-accent-breeze', border: 'border-accent-breeze/30' },
  reduced: { text: 'REDUCED CAP', color: 'text-accent-sunset-soft', bg: 'bg-amber-500', border: 'border-accent-sunset/30' },
  under_construction: { text: 'IN DEV / CONST', color: 'text-accent-breeze', bg: 'bg-accent-breeze', border: 'border-hairline' },
};

export default function MilitaryBaseCard({ base }: MilitaryBaseCardProps) {
  const [expanded, setExpanded] = useState(false);
  const statusCfg = STATUS_CONFIG[base.status];

  return (
    <div className="flex flex-col w-full max-w-sm bg-slate-950/95 border border-hairline font-mono text-body overflow-hidden backdrop-blur-md">
      {/* Header Profile */}
      <div className="p-3 border-b border-hairline flex justify-between items-start bg-canvas-soft/60 relative overflow-hidden">
        {/* Decorative corner accents */}
        <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/20 opacity-50 pointer-events-none" />
        
        <div className="flex gap-4 w-full z-10 relative">
          {/* Base Type Icon */}
          <div className="w-12 h-12 border border-white/20 bg-canvas-card flex items-center justify-center text-2xl shrink-0 text-ink/80">
            {BASE_ICONS[base.type]}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] px-1.5 py-0.5 bg-white/10 border border-white/20 text-ink rounded font-normal leading-none">
                {base.country_code}
              </span>
              <span className="text-[11px] text-accent-breeze uppercase tracking-caption-mono-sm leading-none font-normal">
                {base.type.replace('_', ' ')}
              </span>
            </div>
            <h3 className="text-ink font-normal text-sm leading-tight uppercase tracking-wide truncate w-full" title={base.name}>
              {base.name}
            </h3>
          </div>
        </div>
      </div>

      {/* Core Summary */}
      <div className="p-4 bg-canvas-soft/30 flex flex-col gap-4">
        {/* Status Indicator & Targeting Info */}
        <div className="flex justify-between items-center text-xs">
          <div className={`px-2 py-1 border rounded-sm flex items-center gap-2 bg-canvas/80 ${statusCfg.color} ${statusCfg.border}`}>
            <span className={`w-2 h-2 rounded-full ${statusCfg.bg} animate-pulse`} />
            <span className="font-normal tracking-caption-mono-sm text-[11px]">{statusCfg.text}</span>
          </div>
          <div className="text-body-mid tracking-caption-mono-sm text-[11px] flex items-center gap-1 border border-hairline px-2 py-1 bg-white/5 rounded-sm">
            <svg className="w-3 h-3 text-accent-breeze/50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
            {Math.abs(base.lat).toFixed(3)}°{base.lat >= 0 ? 'N' : 'S'} {Math.abs(base.lng).toFixed(3)}°{base.lng >= 0 ? 'E' : 'W'}
          </div>
        </div>

        {/* Capacity Rating */}
        <div className="flex flex-col gap-1.5">
          <div className="text-[11px] text-body-mid tracking-caption-mono-sm uppercase flex justify-between">
            <span>Logistical Capacity</span>
            <span>CAP</span>
          </div>
          <div className="text-xs text-accent-breeze font-normal bg-cyan-950/30 border border-cyan-900/50 p-2 rounded-sm tracking-wide">
            {base.capacity}
          </div>
        </div>
      </div>

      {/* Expandable Drilldown */}
      <div className={`transition-all duration-300 ease-in-out border-t border-hairline bg-canvas-soft/60 ${expanded ? 'max-h-64' : 'max-h-0'} overflow-y-auto scrollbar-thin scrollbar-thumb-white/10`}>
        <div className="p-4 flex flex-col gap-4">
          {/* Stationed Units Arrays */}
          <div>
            <div className="text-[11px] text-body-mid tracking-caption-mono-sm uppercase mb-3 flex items-center justify-between border-b border-hairline pb-1">
              <span>Known Stationed Units</span>
              <span className="text-body-mid border border-hairline bg-white/5 px-1 rounded">{base.units.length} ORG</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {base.units.length > 0 ? base.units.map((unit, idx) => (
                <span key={idx} className="text-[11px] border border-hairline bg-white/5 hover:bg-white/10 transition-colors text-ink/80 px-2 py-1 rounded-sm flex items-center gap-1 group">
                  <span className="text-accent-breeze/50 group-hover:text-accent-breeze">▶</span>
                  {unit}
                </span>
              )) : (
                <span className="text-xs text-body-mid italic p-2 border border-hairline border-dashed w-full text-center list-none">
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
        className="w-full py-2 bg-canvas hover:bg-canvas-soft border-t border-hairline text-[11px] text-body-mid tracking-caption-mono-sm uppercase flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus-visible:bg-white/10"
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
