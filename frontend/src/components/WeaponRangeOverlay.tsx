'use client';

import React from 'react';

type WeaponType = 'sam' | 'cruise_missile' | 'ballistic_missile' | 'artillery' | 'naval_gun';

interface Weapon {
  name: string;
  lat: number;
  lng: number;
  range_km: number;
  type: WeaponType;
  country_code: string;
}

interface WeaponRangeOverlayProps {
  weapons: Weapon[];
}

const WEAPON_STYLES: Record<WeaponType, { icon: React.ReactNode; color: string; bg: string }> = {
  sam: {
    icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    color: 'text-accent-sunset',
    bg: 'bg-amber-500',
  },
  cruise_missile: { icon: '→', color: 'text-accent-breeze', bg: 'bg-accent-breeze' },
  ballistic_missile: { icon: '↑', color: 'text-hostile', bg: 'bg-hostile' },
  artillery: { icon: '•', color: 'text-accent-breeze', bg: 'bg-accent-breeze' },
  naval_gun: {
    icon: <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>,
    color: 'text-accent-breeze',
    bg: 'bg-blue-500',
  },
};

export default function WeaponRangeOverlay({ weapons }: WeaponRangeOverlayProps) {
  return (
    <div className="flex flex-col gap-3 p-4 bg-slate-950 border border-hairline rounded font-mono text-body w-full max-w-md">
      <div className="text-xs text-body-mid tracking-caption-mono-sm uppercase border-b border-hairline pb-2 mb-2 flex justify-between">
        <span>Weapon Systems Range</span>
        <span className="text-accent-breeze">{weapons.length} DETECTED</span>
      </div>
      
      <div className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10">
        {weapons.map((w, idx) => {
          const style = WEAPON_STYLES[w.type] || WEAPON_STYLES.artillery;
          // max scale 5000km
          const widthPercent = Math.min(100, Math.max(1, (w.range_km / 5000) * 100));

          return (
            <div key={idx} className="bg-canvas-soft/40 border border-hairline p-3 rounded-sm flex gap-4 items-center hover:bg-canvas-soft transition-colors">
              {/* Concentric Circle Viz */}
              <div className="w-12 h-12 shrink-0 relative flex items-center justify-center bg-canvas-soft/50 rounded border border-hairline">
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-40">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="1" className={style.color} strokeDasharray="4 4"/>
                  <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" strokeWidth="1" className={style.color} opacity="0.5"/>
                  <circle cx="50" cy="50" r="15" fill="none" stroke="currentColor" strokeWidth="1" className={style.color} opacity="0.8"/>
                </svg>
                <span className={`text-lg relative z-10 ${style.color} font-normal`}>{style.icon}</span>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-1">
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="text-[11px] font-normal bg-white/10 border border-white/20 px-1 rounded text-ink shrink-0">
                      {w.country_code}
                    </span>
                    <span className="font-normal text-sm truncate uppercase text-ink/90" title={w.name}>
                      {w.name}
                    </span>
                  </div>
                  <div className={`text-[11px] font-normal tracking-caption-mono-sm ${style.color} shrink-0`}>
                    {w.range_km.toLocaleString()} KM
                  </div>
                </div>
                
                {/* Visual Bar */}
                <div className="w-full h-1.5 bg-canvas mt-2 overflow-hidden border border-hairline relative">
                  <div 
                    className={`absolute left-0 top-0 bottom-0 ${style.bg} opacity-80`}
                    style={{ width: `${widthPercent}%` }}
                  />
                  {/* Grid lines in progress bar */}
                  <div className="absolute inset-0 w-full h-full flex justify-between opacity-20 pointer-events-none">
                    <div className="w-px h-full bg-white ml-[20%]" />
                    <div className="w-px h-full bg-white ml-[20%]" />
                    <div className="w-px h-full bg-white ml-[20%]" />
                    <div className="w-px h-full bg-white ml-[20%]" />
                  </div>
                </div>
                
                <div className="text-[11px] flex justify-between tracking-caption-mono-sm text-body-mid mt-1 uppercase">
                  <span>0</span>
                  <span>5000+ MAX</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
