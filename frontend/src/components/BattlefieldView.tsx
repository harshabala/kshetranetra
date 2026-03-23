'use client';

import React from 'react';

// Defines the SVG icons for various military units
const UnitIcon = ({ type, className = '' }: { type: string; className?: string }) => {
  switch (type.toLowerCase()) {
    case 'infantry':
      // Cross (X) inside a rectangle is standard NATO symbol for infantry
      return (
        <svg viewBox="0 0 100 60" className={`w-8 h-5 stroke-current fill-transparent stroke-2 ${className}`}>
          <rect x="5" y="5" width="90" height="50" />
          <line x1="5" y1="5" x2="95" y2="55" />
          <line x1="95" y1="5" x2="5" y2="55" />
        </svg>
      );
    case 'armor':
      // Oval inside rectangle for armor
      return (
        <svg viewBox="0 0 100 60" className={`w-8 h-5 stroke-current fill-transparent stroke-2 ${className}`}>
          <rect x="5" y="5" width="90" height="50" />
          <ellipse cx="50" cy="30" rx="30" ry="15" />
        </svg>
      );
    case 'artillery':
      // Dot (substitute for full NATO symbol) inside rectangle for artillery
      return (
        <svg viewBox="0 0 100 60" className={`w-8 h-5 stroke-current fill-transparent stroke-2 ${className}`}>
          <rect x="5" y="5" width="90" height="50" />
          <circle cx="50" cy="30" r="10" className="fill-current" />
        </svg>
      );
    case 'air':
      // Wing shape or infinity symbol
      return (
        <svg viewBox="0 0 100 60" className={`w-8 h-5 stroke-current fill-transparent stroke-2 ${className}`}>
          <rect x="5" y="5" width="90" height="50" />
          <path d="M 20,40 Q 50,10 80,40 Q 50,30 20,40 z" />
        </svg>
      );
    case 'naval':
      // anchor symbol
      return (
        <svg viewBox="0 0 100 100" className={`w-6 h-6 stroke-current fill-transparent stroke-2 ${className}`}>
          <circle cx="50" cy="20" r="10" />
          <line x1="50" y1="30" x2="50" y2="85" />
          <line x1="30" y1="45" x2="70" y2="45" />
          <path d="M 25,70 Q 50,100 75,70" />
          <line x1="25" y1="70" x2="35" y2="65" />
          <line x1="75" y1="70" x2="65" y2="65" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 100 60" className={`w-8 h-5 stroke-current fill-transparent stroke-2 ${className}`}>
          <rect x="5" y="5" width="90" height="50" />
        </svg>
      );
  }
};

export interface BattlefieldProps {
  scenario: {
    title: string;
    terrain: 'desert' | 'arctic' | 'jungle' | 'urban' | 'naval';
    weather: 'clear' | 'rain' | 'snow' | 'fog';
    time_of_day: 'day' | 'night' | 'dawn' | 'dusk';
    forces_a: Array<{ type: string; count: number; name: string }>;
    forces_b: Array<{ type: string; count: number; name: string }>;
  };
}

export function BattlefieldView({ scenario }: BattlefieldProps) {
  // Terrain gradients
  const getTerrainStyle = (terrain: string) => {
    switch (terrain) {
      case 'desert': return 'from-amber-900 via-amber-700 to-amber-900';
      case 'arctic': return 'from-slate-200 via-cyan-100 to-slate-200';
      case 'jungle': return 'from-green-950 via-green-900 to-green-950';
      case 'urban': return 'from-zinc-800 via-stone-700 to-zinc-800';
      case 'naval': return 'from-blue-950 via-indigo-900 to-blue-950';
      default: return 'from-zinc-900 via-zinc-800 to-zinc-900';
    }
  };

  // Time of Day Tint
  const getTimeTint = (time: string) => {
    switch(time) {
      case 'day': return 'bg-white/5'; // Bright tint
      case 'night': return 'bg-blue-950/60'; // Dark blue overlay
      case 'dawn':
      case 'dusk': return 'bg-orange-900/30'; // Orange tint
      default: return '';
    }
  };

  // Weather animation classes
  const getWeatherClass = (weather: string) => {
    switch (weather) {
      case 'rain': return 'rain-overlay'; 
      case 'snow': return 'snow-overlay';
      case 'fog': return 'bg-zinc-300/30 backdrop-blur-sm';
      default: return '';
    }
  };

  return (
    <div className={`relative w-full min-h-[400px] h-[60vh] rounded-xl overflow-hidden border-2 border-cyan-900 shadow-2xl bg-gradient-to-br ${getTerrainStyle(scenario.terrain)}`}>
      {/* Time of Day Overlay */}
      <div className={`absolute inset-0 z-10 pointer-events-none transition-colors duration-1000 ${getTimeTint(scenario.time_of_day)}`} />
      
      {/* Weather Overlay */}
      <div className={`absolute inset-0 z-20 pointer-events-none ${getWeatherClass(scenario.weather)}`}>
        {scenario.weather === 'rain' && (
           <div className="absolute inset-0 opacity-40 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQwIj48cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSI0MCIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iMC4yIi8+PC9zdmc+')] mix-blend-overlay animate-[fall_0.5s_linear_infinite]" style={{backgroundSize: '20px 100px'}} />
        )}
        {scenario.weather === 'snow' && (
           <div className="absolute inset-0 opacity-60 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPjxjaXJjbGUgY3g9IjQiIGN5PSI0IiByPSIyIiBmaWxsPSIjZmZmIiBvcGFjaXR5PSIwLjMiLz48L3N2Zz4=')] mix-blend-screen animate-[fall_3s_linear_infinite]" style={{backgroundSize: '100px 100px'}} />
        )}
      </div>

      <div className="relative z-30 h-full flex flex-col p-4">
        {/* Header Ribbon */}
        <div className="flex justify-between items-center mb-6 bg-zinc-950/80 backdrop-blur-md border border-cyan-900/50 rounded p-3">
          <h2 className="text-xl font-bold uppercase tracking-widest text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
            {scenario.title}
          </h2>
          <div className="flex gap-4 text-xs font-mono text-cyan-200">
            <span className="bg-cyan-950/50 px-2 py-1 rounded border border-cyan-900">TERRAIN: {scenario.terrain.toUpperCase()}</span>
            <span className="bg-cyan-950/50 px-2 py-1 rounded border border-cyan-900">TIME: {scenario.time_of_day.toUpperCase()}</span>
            <span className="bg-cyan-950/50 px-2 py-1 rounded border border-cyan-900">WX: {scenario.weather.toUpperCase()}</span>
          </div>
        </div>

        {/* Tactical Layout */}
        <div className="flex-1 flex items-stretch justify-between relative gap-4">
          
          {/* Central Engagement Zone */}
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1/3 md:w-1/4 border-2 border-dashed border-rose-500/50 rounded-full flex items-center justify-center animate-[pulse_2s_ease-in-out_infinite] bg-rose-500/5">
            <div className="text-center">
              <span className="block text-rose-500/60 font-mono text-xs tracking-widest font-bold rotate-90 md:rotate-0">
                ENGAGEMENT ZONE
              </span>
            </div>
          </div>

          {/* BLUE FORCE (Left) */}
          <div className="w-1/3 lg:w-1/4 flex flex-col justify-center gap-4">
            <div className="bg-blue-950/80 border border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)] rounded-lg p-4 backdrop-blur-md">
              <h3 className="text-blue-400 font-bold mb-4 flex items-center gap-2 border-b border-blue-900/50 pb-2">
                <span className="w-3 h-3 bg-blue-500 rounded-sm inline-block" />
                BLUE FORCE
              </h3>
              <div className="space-y-3">
                {scenario.forces_a.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-blue-100 text-sm bg-blue-900/30 p-2 rounded">
                    <div className="flex items-center gap-3">
                      <UnitIcon type={f.type} className="text-blue-400" />
                      <span className="font-mono">{f.name}</span>
                    </div>
                    <span className="font-mono font-bold">{f.count.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RED FORCE (Right) */}
          <div className="w-1/3 lg:w-1/4 flex flex-col justify-center gap-4 z-40">
            <div className="bg-rose-950/80 border border-rose-500 shadow-[0_0_15px_rgba(244,63,94,0.2)] rounded-lg p-4 backdrop-blur-md">
              <h3 className="text-rose-400 font-bold mb-4 flex justify-end items-center gap-2 border-b border-rose-900/50 pb-2">
                RED FORCE
                <span className="w-3 h-3 bg-rose-500 rounded-sm inline-block" />
              </h3>
              <div className="space-y-3">
                {scenario.forces_b.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-rose-100 text-sm bg-rose-900/30 p-2 rounded">
                    <span className="font-mono font-bold">{f.count.toLocaleString()}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-right">{f.name}</span>
                      <UnitIcon type={f.type} className="text-rose-400" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fall {
          from { transform: translateY(-100px); }
          to { transform: translateY(100vh); }
        }
      `}} />
    </div>
  );
}
