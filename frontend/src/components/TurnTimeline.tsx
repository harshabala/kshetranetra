'use client';

import React, { useState, useRef, useEffect } from 'react';

export interface TimelineEvent {
  type: 'MOVEMENT' | 'ENGAGEMENT' | 'INTELLIGENCE' | 'LOGISTICS' | 'DIPLOMATIC' | string;
  description: string;
  impact: string;
}

export interface TurnData {
  turn_number: number;
  phase: 'PLANNING' | 'EXECUTION' | 'ASSESSMENT' | string;
  events: TimelineEvent[];
  timestamp: string;
}

export interface TurnTimelineProps {
  turns: TurnData[];
  currentTurn: number;
}

const getEventColor = (type: string) => {
  switch (type.toUpperCase()) {
    case 'MOVEMENT': return 'text-blue-400 border-blue-500/30 bg-blue-950/20';
    case 'ENGAGEMENT': return 'text-rose-400 border-rose-500/30 bg-rose-950/20';
    case 'INTELLIGENCE': return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20';
    case 'LOGISTICS': return 'text-amber-400 border-amber-500/30 bg-amber-950/20';
    case 'DIPLOMATIC': return 'text-purple-400 border-purple-500/30 bg-purple-950/20';
    default: return 'text-zinc-400 border-zinc-500/30 bg-zinc-900/20';
  }
};

const getEventDotColor = (type: string) => {
  switch (type.toUpperCase()) {
    case 'MOVEMENT': return 'bg-blue-500';
    case 'ENGAGEMENT': return 'bg-rose-500';
    case 'INTELLIGENCE': return 'bg-cyan-500';
    case 'LOGISTICS': return 'bg-amber-500';
    case 'DIPLOMATIC': return 'bg-purple-500';
    default: return 'bg-zinc-500';
  }
};

const getEventIcon = (type: string) => {
  switch (type.toUpperCase()) {
    case 'MOVEMENT': return '⇶';
    case 'ENGAGEMENT': return '⚔';
    case 'INTELLIGENCE': return '👁';
    case 'LOGISTICS': return '⚙';
    case 'DIPLOMATIC': return '🤝';
    default: return '•';
  }
};

export function TurnTimeline({ turns, currentTurn }: TurnTimelineProps) {
  const [selectedTurnNum, setSelectedTurnNum] = useState<number>(currentTurn);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeNodeRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll to center the current turn
  useEffect(() => {
    if (scrollContainerRef.current && activeNodeRef.current) {
      const container = scrollContainerRef.current;
      const node = activeNodeRef.current;
      
      const scrollPosition = node.offsetLeft - (container.offsetWidth / 2) + (node.offsetWidth / 2);
      
      container.scrollTo({
        left: scrollPosition,
        behavior: 'smooth'
      });
    }
  }, [currentTurn]);

  // Sync selected turn if currentTurn changes
  useEffect(() => {
    setSelectedTurnNum(currentTurn);
  }, [currentTurn]);

  const selectedTurnData = turns.find(t => t.turn_number === selectedTurnNum) || turns[turns.length - 1];

  return (
    <div className="w-full bg-zinc-950 border border-cyan-900/30 rounded-xl overflow-hidden font-sans shadow-2xl flex flex-col">
      {/* Header */}
      <div className="bg-zinc-900/50 p-4 border-b border-cyan-900/50 flex justify-between items-center">
        <h2 className="text-xl font-bold tracking-widest text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.3)]">
          TIMELINE
        </h2>
        <div className="flex gap-4 font-mono text-xs">
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-500" /> MOVEMENT</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-rose-500" /> ENGAGEMENT</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyan-500" /> INTEL</div>
          <div className="flex items-center gap-2 hidden sm:flex"><span className="w-2 h-2 rounded-full bg-amber-500" /> LOGISTICS</div>
        </div>
      </div>

      {/* Timeline Scroll Area */}
      <div 
        ref={scrollContainerRef}
        className="w-full overflow-x-auto py-8 px-1/2 flex items-center bg-zinc-900/20 custom-scrollbar relative min-h-[160px]"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#0891b2 #18181b' }}
      >
        <div className="flex items-center px-[50vw] md:px-[25vw]">
          <div className="absolute left-0 right-0 h-0.5 bg-cyan-900/30 top-1/2 -translate-y-1/2 z-0" />
          
          {turns.map((turn, idx) => {
            const isCurrent = turn.turn_number === currentTurn;
            const isSelected = turn.turn_number === selectedTurnNum;
            const isPast = turn.turn_number < currentTurn;
            
            return (
              <div key={turn.turn_number} className="relative z-10 flex flex-col items-center mx-8">
                {/* Phase Label */}
                <span className={`absolute -top-8 text-[10px] uppercase font-mono tracking-widest whitespace-nowrap ${isCurrent ? 'text-cyan-400' : 'text-zinc-600'}`}>
                  {turn.phase}
                </span>

                {/* Node */}
                <button
                  ref={isCurrent ? activeNodeRef : null}
                  onClick={() => setSelectedTurnNum(turn.turn_number)}
                  className={`relative w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                    isSelected ? 'bg-cyan-900 border-cyan-400 scale-125 shadow-[0_0_15px_rgba(34,211,238,0.5)]' :
                    isCurrent ? 'bg-zinc-800 border-cyan-500 animate-[pulse_2s_ease-in-out_infinite]' :
                    isPast ? 'bg-zinc-800 border-zinc-500 hover:border-cyan-600' :
                    'bg-zinc-900 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  <span className={`text-[10px] font-mono font-bold ${
                    isSelected || isCurrent ? 'text-cyan-50' :
                    isPast ? 'text-zinc-400' : 'text-zinc-600'
                  }`}>
                    {turn.turn_number}
                  </span>
                </button>

                {/* Timestamp */}
                <span className={`absolute -bottom-6 text-[9px] font-mono whitespace-nowrap ${isSelected ? 'text-cyan-500' : 'text-zinc-600'}`}>
                  {turn.timestamp}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Turn Details Panel */}
      {selectedTurnData && (
        <div className="bg-zinc-900/60 p-6 border-t border-cyan-900/30 min-h-[300px]">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-zinc-800">
            <h3 className="text-xl font-mono text-cyan-300">
              TURN {selectedTurnData.turn_number} <span className="text-zinc-500 text-sm ml-2">[{selectedTurnData.phase}]</span>
            </h3>
            <span className="text-zinc-500 text-sm font-mono">{selectedTurnData.timestamp}</span>
          </div>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {selectedTurnData.events.length === 0 ? (
              <div className="text-zinc-500 italic text-center py-8">No significant events recorded for this turn.</div>
            ) : (
              selectedTurnData.events.map((event, idx) => (
                <div key={idx} className={`p-4 rounded border ${getEventColor(event.type)} transition-colors`}>
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`w-6 h-6 rounded-sm flex items-center justify-center text-zinc-900 font-bold ${getEventDotColor(event.type)}`}>
                      {getEventIcon(event.type)}
                    </span>
                    <span className="font-bold text-sm tracking-widest">{event.type}</span>
                  </div>
                  <p className="text-zinc-300 text-sm leading-relaxed mb-3">
                    {event.description}
                  </p>
                  <div className="text-xs bg-zinc-950/50 p-2 rounded border border-inherit font-mono">
                    <span className="opacity-70">IMPACT: </span>
                    <span className="font-semibold">{event.impact}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Custom Scrollbar Styles for the component */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          height: 6px;
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(24, 24, 27, 0.5);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(8, 145, 178, 0.5);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(34, 211, 238, 0.8);
        }
      `}} />
    </div>
  );
}
