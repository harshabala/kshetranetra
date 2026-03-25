'use client';

import React from 'react';
import { BattlefieldView } from './BattlefieldView';

// Inline mock components for the WarRoom panels that may not exist natively
const CasualtyTracker = ({ turns, currentTurn }: { turns: any[], currentTurn: number }) => (
  <div className="h-full flex flex-col p-4">
    <div className="text-xs text-white/50 mb-4 tracking-widest uppercase border-b border-white/10 pb-2">Casualty Tracker</div>
    <div className="flex-1 flex flex-col gap-4 font-mono text-sm">
      <div className="bg-red-950/20 border border-red-500/20 p-3">
        <div className="text-red-400 font-bold mb-2 tracking-widest text-xs border-b border-red-500/20 pb-1">PLA (CHN)</div>
        <div className="flex justify-between py-1"><span>INFANTRY:</span><span className="text-red-300">-4,2{currentTurn}0</span></div>
        <div className="flex justify-between py-1 border-t border-white/5"><span>ARMOR:</span><span className="text-red-300">-{100 + currentTurn * 12}</span></div>
        <div className="flex justify-between py-1 border-t border-white/5"><span>AIR:</span><span className="text-red-300">-{20 + currentTurn * 3}</span></div>
      </div>
      
      <div className="bg-blue-950/20 border border-blue-500/20 p-3">
        <div className="text-blue-400 font-bold mb-2 tracking-widest text-xs border-b border-blue-500/20 pb-1">COALITION (USA, JPN, TWN)</div>
        <div className="flex justify-between py-1"><span>INFANTRY:</span><span className="text-blue-300">-1,8{currentTurn}0</span></div>
        <div className="flex justify-between py-1 border-t border-white/5"><span>ARMOR:</span><span className="text-blue-300">-{50 + currentTurn * 5}</span></div>
        <div className="flex justify-between py-1 border-t border-white/5"><span>AIR:</span><span className="text-blue-300">-{10 + currentTurn * 2}</span></div>
      </div>
    </div>
  </div>
);

const TurnTimeline = ({ turns, currentTurn }: { turns: any[], currentTurn: number }) => (
  <div className="flex-1 px-4 py-2 flex flex-col justify-center">
    <div className="text-xs text-white/30 mb-2 tracking-widest uppercase">Timeline Progression</div>
    <div className="flex items-center gap-1">
      {turns.map((t, i) => {
        const turnNum = i + 1;
        const isPast = turnNum < currentTurn;
        const isCurrent = turnNum === currentTurn;
        const isFuture = turnNum > currentTurn;
        
        return (
          <div 
            key={i} 
            className={`h-8 flex-1 flex items-center justify-center text-xs border transition-colors ${
              isPast ? 'bg-cyan-900/30 border-cyan-500/30 text-cyan-500/50' :
              isCurrent ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 shadow-[0_0_10px_theme(colors.cyan.500/20)]' :
              'bg-black/20 border-white/5 text-white/20'
            }`}
          >
            T{turnNum.toString().padStart(2, '0')}
          </div>
        );
      })}
    </div>
  </div>
);

interface WarRoomProps {
  scenario: any;
  turns: any[];
  currentTurn: number;
}

export default function WarRoom({ scenario, turns, currentTurn }: WarRoomProps) {
  // We use currentTurn - 1 as index for 0-indexed arrays, safely default to empty events if uninitialized
  const turnIndex = Math.max(0, currentTurn - 1);
  const currentEvents = turns[turnIndex]?.events || [];

  return (
    <div className="flex flex-col h-full w-full bg-slate-950 text-slate-300 font-mono">
      {/* Top bar */}
      <div className="flex justify-between items-center p-3 border-b border-white/10 bg-black text-sm shrink-0">
        <div className="font-bold text-cyan-500 tracking-widest uppercase flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
          {scenario.title || 'UNKNOWN SCENARIO'}
        </div>
        <div className="text-white/40 flex items-center gap-6 text-xs uppercase tracking-widest">
          <div><span className="text-white/20 mr-2">TERRAIN</span><span className="text-white/80">{scenario.terrain || 'N/A'}</span></div>
          <div><span className="text-white/20 mr-2">WEATHER</span><span className="text-white/80">{scenario.weather || 'N/A'}</span></div>
          <div><span className="text-white/20 mr-2">TIME</span><span className="text-white/80">{scenario.time || 'N/A'}</span></div>
        </div>
      </div>

      {/* Main Grid: 3 columns -> Left (30%), Center (40%), Right (30%) */}
      {/* 1fr roughly handles the vertical fill, then bottom takes fixed height */}
      <div className="flex-1 grid grid-cols-10 grid-rows-[1fr_auto] min-h-0 overflow-hidden">
        
        {/* Left Panel - 30% */}
        <div className="col-span-3 border-r border-white/5 flex flex-col bg-slate-900/40 relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[10px] text-white/40 p-2 border-b border-white/5 tracking-widest bg-black/60 backdrop-blur uppercase">
            Battlefield View
          </div>
          <div className="flex-1 relative pt-8">
            {/* If BattlefieldView is empty/unconfigured it might just take normal space */}
            <BattlefieldView scenario={{
              title: scenario.title || 'Active Theater',
              terrain: (scenario.terrain?.toLowerCase() as any) || 'desert',
              weather: (scenario.weather?.toLowerCase() as any) || 'clear',
              time_of_day: (scenario.time?.toLowerCase() as any) || 'day',
              forces_a: [],
              forces_b: []
            }} />
          </div>
        </div>

        {/* Center Panel - 40% */}
        <div className="col-span-4 border-r border-white/5 flex flex-col bg-slate-900/60 relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[10px] text-white/40 p-2 border-b border-white/5 tracking-widest bg-black/80 backdrop-blur uppercase flex justify-between">
            <span>Event Feed</span>
            <span className="text-cyan-500/50">T{currentTurn.toString().padStart(2, '0')} LOG</span>
          </div>
          <div className="flex-1 overflow-y-auto pt-10 p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10">
            {currentEvents.length === 0 ? (
              <div className="text-white/20 italic text-center mt-10 text-sm">Awaiting intel...</div>
            ) : (
              currentEvents.map((ev: any, idx: number) => (
                <div key={idx} className={`p-3 border border-white/5 bg-black/40 rounded-sm border-l-2 ${
                  ev.type === 'ENGAGEMENT' ? 'border-l-red-500' :
                  ev.type === 'MOVEMENT' ? 'border-l-blue-500' :
                  ev.type === 'INTELLIGENCE' ? 'border-l-cyan-500' :
                  'border-l-amber-500'
                }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[10px] tracking-widest font-bold uppercase ${
                      ev.type === 'ENGAGEMENT' ? 'text-red-500' :
                      ev.type === 'MOVEMENT' ? 'text-blue-500' :
                      ev.type === 'INTELLIGENCE' ? 'text-cyan-500' :
                      'text-amber-500'
                    }`}>
                      {ev.type}
                    </span>
                    <span className="text-[10px] text-white/20">{(Date.now() - idx * 60000).toString().slice(-6)}</span>
                  </div>
                  <div className="text-sm text-white/80">{ev.description}</div>
                </div>
              ))
            )}
            
            {/* Blinking cursor at bottom of log */}
            <div className="flex items-center gap-2 text-cyan-500 mt-4 opacity-50">
              <span className="text-xs">&gt;</span>
              <span className="w-2 h-4 bg-cyan-500 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Right Panel - 30% */}
        <div className="col-span-3 flex flex-col bg-slate-900/40 relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[10px] text-white/40 p-2 border-b border-white/5 tracking-widest bg-black/60 backdrop-blur uppercase">
            Forces & Casualties
          </div>
          <div className="flex-1 overflow-y-auto pt-8">
            <CasualtyTracker turns={turns} currentTurn={currentTurn} />
          </div>
        </div>

        {/* Bottom Timeline */}
        <div className="col-span-10 h-20 border-t border-white/5 bg-black/60 flex flex-col">
          <TurnTimeline turns={turns} currentTurn={currentTurn} />
        </div>
      </div>
    </div>
  );
}
