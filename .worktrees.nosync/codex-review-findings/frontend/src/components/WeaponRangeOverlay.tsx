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

const WEAPON_STYLES: Record<WeaponType, { icon: string; color: string; bg: string }> = {
  sam: { icon: '🛡', color: 'text-amber-500', bg: 'bg-amber-500' },
  cruise_missile: { icon: '→', color: 'text-cyan-500', bg: 'bg-cyan-500' },
  ballistic_missile: { icon: '↑', color: 'text-red-500', bg: 'bg-red-500' },
  artillery: { icon: '•', color: 'text-green-500', bg: 'bg-green-500' },
  naval_gun: { icon: '⚓', color: 'text-blue-500', bg: 'bg-blue-500' },
};

export default function WeaponRangeOverlay({ weapons }: WeaponRangeOverlayProps) {
  return (
    <div className="flex flex-col gap-3 p-4 bg-slate-950 border border-white/10 rounded font-mono text-slate-300 w-full max-w-md">
      <div className="text-xs text-white/50 tracking-widest uppercase border-b border-white/10 pb-2 mb-2 flex justify-between">
        <span>Weapon Systems Range</span>
        <span className="text-cyan-500">{weapons.length} DETECTED</span>
      </div>
      
      <div className="flex flex-col gap-4 max-h-[60vh] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-white/10">
        {weapons.map((w, idx) => {
          const style = WEAPON_STYLES[w.type] || WEAPON_STYLES.artillery;
          // max scale 5000km
          const widthPercent = Math.min(100, Math.max(1, (w.range_km / 5000) * 100));

          return (
            <div key={idx} className="bg-black/40 border border-white/5 p-3 rounded-sm flex gap-4 items-center hover:bg-white/5 transition-colors">
              {/* Concentric Circle Viz */}
              <div className="w-12 h-12 shrink-0 relative flex items-center justify-center bg-black/50 rounded shadow-[inset_0_0_8px_rgba(255,255,255,0.05)] border border-white/5">
                <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full opacity-40">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="1" className={style.color} strokeDasharray="4 4"/>
                  <circle cx="50" cy="50" r="30" fill="none" stroke="currentColor" strokeWidth="1" className={style.color} opacity="0.5"/>
                  <circle cx="50" cy="50" r="15" fill="none" stroke="currentColor" strokeWidth="1" className={style.color} opacity="0.8"/>
                </svg>
                <span className={`text-lg relative z-10 ${style.color} font-bold drop-shadow-[0_0_5px_currentColor]`}>{style.icon}</span>
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-1">
                  <div className="flex items-center gap-2 truncate pr-2">
                    <span className="text-[10px] font-bold bg-white/10 border border-white/20 px-1 rounded text-white shrink-0">
                      {w.country_code}
                    </span>
                    <span className="font-bold text-sm truncate uppercase text-white/90" title={w.name}>
                      {w.name}
                    </span>
                  </div>
                  <div className={`text-[10px] font-bold tracking-widest ${style.color} shrink-0`}>
                    {w.range_km.toLocaleString()} KM
                  </div>
                </div>
                
                {/* Visual Bar */}
                <div className="w-full h-1.5 bg-black rounded-full mt-2 overflow-hidden border border-white/5 relative">
                  <div 
                    className={`absolute left-0 top-0 bottom-0 ${style.bg} shadow-[0_0_8px_currentColor] opacity-80`}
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
                
                <div className="text-[8px] flex justify-between tracking-widest text-white/30 mt-1 uppercase">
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
