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
    case 'MOVEMENT': return 'text-accent-breeze border-hairline bg-canvas-soft/20';
    case 'ENGAGEMENT': return 'text-rose-400 border-rose-500/30 bg-rose-950/20';
    case 'INTELLIGENCE': return 'text-accent-breeze border-hairline bg-cyan-950/20';
    case 'LOGISTICS': return 'text-accent-sunset-soft border-accent-sunset/30 bg-canvas-soft';
    case 'DIPLOMATIC': return 'text-purple-400 border-purple-500/30 bg-purple-950/20';
    default: return 'text-zinc-400 border-hairline/30 bg-canvas-card/20';
  }
};

const getEventDotColor = (type: string) => {
  switch (type.toUpperCase()) {
    case 'MOVEMENT': return 'bg-blue-500';
    case 'ENGAGEMENT': return 'bg-rose-500';
    case 'INTELLIGENCE': return 'bg-accent-breeze';
    case 'LOGISTICS': return 'bg-amber-500';
    case 'DIPLOMATIC': return 'bg-purple-500';
    default: return 'bg-zinc-500';
  }
};

const getEventIcon = (type: string) => {
  switch (type.toUpperCase()) {
    case 'MOVEMENT': return '⇶';
    case 'ENGAGEMENT':
      return <svg className="w-3 h-3 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    case 'INTELLIGENCE':
      return <svg className="w-3 h-3 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>;
    case 'LOGISTICS':
      return <svg className="w-3 h-3 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" strokeLinecap="round" /></svg>;
    case 'DIPLOMATIC':
      return <svg className="w-3 h-3 inline-block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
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
    <div className="w-full bg-canvas border border-cyan-900/30 overflow-hidden font-sans flex flex-col">
      {/* Header */}
      <div className="bg-canvas-card/50 p-4 border-b border-cyan-900/50 flex justify-between items-center">
        <h2 className="text-xl font-normal tracking-caption-mono-sm text-accent-breeze">
          TIMELINE
        </h2>
        <div className="flex gap-4 font-mono text-xs">
          <div className="flex items-center gap-2"><span className="w-2 h-2 bg-blue-500" /> MOVEMENT</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 bg-rose-500" /> ENGAGEMENT</div>
          <div className="flex items-center gap-2"><span className="w-2 h-2 bg-accent-breeze" /> INTEL</div>
          <div className="flex items-center gap-2 hidden sm:flex"><span className="w-2 h-2 bg-amber-500" /> LOGISTICS</div>
        </div>
      </div>

      {/* Timeline Scroll Area */}
      <div 
        ref={scrollContainerRef}
        className="w-full overflow-x-auto py-8 px-1/2 flex items-center bg-canvas-card/20 custom-scrollbar relative min-h-[160px]"
        style={{ scrollbarWidth: 'thin', scrollbarColor: '#0891b2 #18181b' }}
      >
        <div className="flex items-center px-[50vw] md:px-[25vw]">
          <div className="absolute left-0 right-0 h-0.5 bg-canvas-soft top-1/2 -translate-y-1/2 z-0" />
          
          {turns.map((turn, idx) => {
            const isCurrent = turn.turn_number === currentTurn;
            const isSelected = turn.turn_number === selectedTurnNum;
            const isPast = turn.turn_number < currentTurn;
            
            return (
              <div key={turn.turn_number} className="relative z-10 flex flex-col items-center mx-8">
                {/* Phase Label */}
                <span className={`absolute -top-8 text-[11px] uppercase font-mono tracking-caption-mono-sm whitespace-nowrap ${isCurrent ? 'text-accent-breeze' : 'text-zinc-600'}`}>
                  {turn.phase}
                </span>

                {/* Node */}
                <button
                  ref={isCurrent ? activeNodeRef : null}
                  onClick={() => setSelectedTurnNum(turn.turn_number)}
                  className={`relative w-8 h-8 border-2 flex items-center justify-center transition-all duration-300 ${ isSelected ? 'bg-canvas-soft border-accent-breeze scale-125' : isCurrent ? 'bg-zinc-800 border-hairline animate-[pulse_2s_ease-in-out_infinite]' : isPast ? 'bg-zinc-800 border-hairline hover:border-accent-breeze' : 'bg-canvas-card border-hairline hover:border-hairline' }`}
                >
                  <span className={`text-[11px] font-mono font-normal ${ isSelected || isCurrent ? 'text-cyan-50' : isPast ? 'text-zinc-400' : 'text-zinc-600' }`}>
                    {turn.turn_number}
                  </span>
                </button>

                {/* Timestamp */}
                <span className={`absolute -bottom-6 text-[11px] font-mono whitespace-nowrap ${isSelected ? 'text-accent-breeze' : 'text-zinc-600'}`}>
                  {turn.timestamp}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Turn Details Panel */}
      {selectedTurnData && (
        <div className="bg-canvas-card/60 p-6 border-t border-cyan-900/30 min-h-[300px]">
          <div className="flex items-center justify-between mb-6 pb-2 border-b border-hairline">
            <h3 className="text-xl font-mono text-accent-breeze">
              TURN {selectedTurnData.turn_number} <span className="text-body-mid text-sm ml-2">[{selectedTurnData.phase}]</span>
            </h3>
            <span className="text-body-mid text-sm font-mono">{selectedTurnData.timestamp}</span>
          </div>

          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
            {selectedTurnData.events.length === 0 ? (
              <div className="text-body-mid italic text-center py-8">No significant events recorded for this turn.</div>
            ) : (
              selectedTurnData.events.map((event, idx) => (
                <div key={idx} className={`p-4 border ${getEventColor(event.type)} transition-colors`}>
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`w-6 h-6 flex items-center justify-center text-zinc-900 font-normal ${getEventDotColor(event.type)}`}>
                      {getEventIcon(event.type)}
                    </span>
                    <span className="font-normal text-sm tracking-caption-mono-sm">{event.type}</span>
                  </div>
                  <p className="text-zinc-300 text-sm leading-relaxed mb-3">
                    {event.description}
                  </p>
                  <div className="text-xs bg-canvas/50 p-2 border border-inherit font-mono">
                    <span className="opacity-70">IMPACT: </span>
                    <span className="font-normal">{event.impact}</span>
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
