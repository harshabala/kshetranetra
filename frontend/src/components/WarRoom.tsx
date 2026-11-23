'use client';

import React from 'react';
import { BattlefieldView } from './BattlefieldView';

// Inline mock components for the WarRoom panels that may not exist natively
const CasualtyTracker = ({ turns, currentTurn }: { turns: any[], currentTurn: number }) => (
  <div className="h-full flex flex-col p-4">
    <div className="text-xs text-body-mid mb-4 tracking-caption-mono-sm uppercase border-b border-hairline pb-2">Casualty Tracker</div>
    <div className="flex-1 flex flex-col gap-4 font-mono text-sm">
      <div className="bg-canvas-soft border border-hostile/20 p-3">
        <div className="text-hostile font-normal mb-2 tracking-caption-mono-sm text-xs border-b border-hostile/20 pb-1">PLA (CHN)</div>
        <div className="flex justify-between py-1"><span>INFANTRY:</span><span className="text-hostile">-4,2{currentTurn}0</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>ARMOR:</span><span className="text-hostile">-{100 + currentTurn * 12}</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>AIR:</span><span className="text-hostile">-{20 + currentTurn * 3}</span></div>
      </div>
      
      <div className="bg-canvas-soft/20 border border-hairline p-3">
        <div className="text-accent-breeze font-normal mb-2 tracking-caption-mono-sm text-xs border-b border-hairline pb-1">COALITION (USA, JPN, TWN)</div>
        <div className="flex justify-between py-1"><span>INFANTRY:</span><span className="text-blue-300">-1,8{currentTurn}0</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>ARMOR:</span><span className="text-blue-300">-{50 + currentTurn * 5}</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>AIR:</span><span className="text-blue-300">-{10 + currentTurn * 2}</span></div>
      </div>
    </div>
  </div>
);

const TurnTimeline = ({ turns, currentTurn }: { turns: any[], currentTurn: number }) => (
  <div className="flex-1 px-4 py-2 flex flex-col justify-center">
    <div className="text-xs text-body-mid mb-2 tracking-caption-mono-sm uppercase">Timeline Progression</div>
    <div className="flex items-center gap-1">
      {turns.map((t, i) => {
        const turnNum = i + 1;
        const isPast = turnNum < currentTurn;
        const isCurrent = turnNum === currentTurn;
        const isFuture = turnNum > currentTurn;
        
        return (
          <div 
            key={i} 
            className={`h-8 flex-1 flex items-center justify-center text-xs border transition-colors ${ isPast ? 'bg-canvas-soft border-hairline text-accent-breeze/50' : isCurrent ? 'bg-accent-breeze/20 border-accent-breeze text-accent-breeze border border-hairline' : 'bg-canvas-soft/20 border-hairline text-ink/20' }`}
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
    <div className="flex flex-col h-full w-full bg-slate-950 text-body font-mono">
      {/* Top bar */}
      <div className="flex justify-between items-center p-3 border-b border-hairline bg-canvas text-sm shrink-0">
        <div className="font-normal text-accent-breeze tracking-caption-mono-sm uppercase flex items-center gap-3">
          <div className="w-2 h-2 bg-accent-breeze animate-pulse motion-reduce:hidden" />
          {scenario.title || 'UNKNOWN SCENARIO'}
        </div>
        <div className="text-body-mid flex items-center gap-6 text-xs uppercase tracking-caption-mono-sm">
          <div><span className="text-ink/20 mr-2">TERRAIN</span><span className="text-ink/80">{scenario.terrain || 'N/A'}</span></div>
          <div><span className="text-ink/20 mr-2">WEATHER</span><span className="text-ink/80">{scenario.weather || 'N/A'}</span></div>
          <div><span className="text-ink/20 mr-2">TIME</span><span className="text-ink/80">{scenario.time || 'N/A'}</span></div>
        </div>
      </div>

      {/* Main Grid: 3 columns -> Left (30%), Center (40%), Right (30%) */}
      {/* 1fr roughly handles the vertical fill, then bottom takes fixed height */}
      <div className="flex-1 grid grid-cols-10 grid-rows-[1fr_auto] min-h-0 overflow-hidden">
        
        {/* Left Panel - 30% */}
        <div className="col-span-3 border-r border-hairline flex flex-col bg-canvas-soft relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[11px] text-body-mid p-2 border-b border-hairline tracking-caption-mono-sm bg-canvas-soft/60 backdrop-blur uppercase">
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
        <div className="col-span-4 border-r border-hairline flex flex-col bg-canvas-card/60 relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[11px] text-body-mid p-2 border-b border-hairline tracking-caption-mono-sm bg-canvas/80 backdrop-blur uppercase flex justify-between">
            <span>SITREP FEED // TACTICAL INCIDENTS</span>
            <span className="text-accent-breeze/50">OPERATIONAL PHASE {currentTurn.toString().padStart(2, '0')}</span>
          </div>
          <div className="flex-1 overflow-y-auto pt-10 p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10">
            {currentEvents.length === 0 ? (
              <div className="text-ink/20 italic text-center mt-10 text-sm">Awaiting intel...</div>
            ) : (
              currentEvents.map((ev: any, idx: number) => (
                <div key={idx} className={`p-3 border rounded-sm ${ ev.type === 'ENGAGEMENT' ? 'bg-hostile/10 border-hostile/40' : ev.type === 'MOVEMENT' ? 'bg-accent-breeze/10 border-accent-breeze/40' : ev.type === 'INTELLIGENCE' ? 'bg-accent-twilight/10 border-accent-twilight/40' : 'bg-accent-sunset/10 border-accent-sunset/40' }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[11px] tracking-caption-mono-sm font-normal uppercase ${ ev.type === 'ENGAGEMENT' ? 'text-hostile' : ev.type === 'MOVEMENT' ? 'text-accent-breeze' : ev.type === 'INTELLIGENCE' ? 'text-accent-breeze' : 'text-accent-sunset' }`}>
                      {ev.type}
                    </span>
                    <span className="text-[11px] text-ink/20">{(Date.now() - idx * 60000).toString().slice(-6)}</span>
                  </div>
                  <div className="text-sm text-ink/80">{ev.description}</div>
                </div>
              ))
            )}
            
            {/* Blinking cursor at bottom of log */}
            <div className="flex items-center gap-2 text-accent-breeze mt-4 opacity-50">
              <span className="text-xs">&gt;</span>
              <span className="w-2 h-4 bg-accent-breeze animate-pulse motion-reduce:hidden" />
            </div>
          </div>
        </div>

        {/* Right Panel - 30% */}
        <div className="col-span-3 flex flex-col bg-canvas-soft relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[11px] text-body-mid p-2 border-b border-hairline tracking-caption-mono-sm bg-canvas-soft/60 backdrop-blur uppercase">
            Forces & Casualties
          </div>
          <div className="flex-1 overflow-y-auto pt-8">
            <CasualtyTracker turns={turns} currentTurn={currentTurn} />
          </div>
        </div>

        {/* Bottom Timeline */}
        <div className="col-span-10 h-20 border-t border-hairline bg-canvas-soft/60 flex flex-col">
          <TurnTimeline turns={turns} currentTurn={currentTurn} />
        </div>
      </div>
    </div>
  );
}
