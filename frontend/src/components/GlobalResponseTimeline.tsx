'use client';

import React from 'react';

export interface TimelineEvent {
  time: string;
  actor: string;
  action: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

interface GlobalResponseTimelineProps {
  events?: TimelineEvent[];
}

const DEFAULT_EVENTS: TimelineEvent[] = [
  { time: '04:00Z', actor: 'NATO', action: 'Baltic Air Policing Scramble', severity: 'medium' },
  { time: '05:12Z', actor: 'CN', action: 'South China Sea Drills Initiated', severity: 'high' }
];

const GlobalResponseTimeline: React.FC<GlobalResponseTimelineProps> = ({ events = DEFAULT_EVENTS }) => {
  const displayEvents = events && events.length > 0 ? events : DEFAULT_EVENTS;

  return (
    <div className="font-mono text-[10px] space-y-4 uppercase">
      <div className="flex justify-between items-center border-b border-hairline pb-2">
        <span className="text-body-mid font-normal tracking-caption-mono-sm">Operational Timeline // T-Minus 24H</span>
        <span className="text-accent-breeze font-normal">SYNC_ON // REAL_TIME</span>
      </div>

      <div className="relative pl-4 space-y-6 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-px before:bg-white/10">
        {displayEvents.map((event, i) => (
          <div key={i} className="relative group">
            <div className={`absolute -left-[21px] top-1 w-2.5 h-2.5 border border-[#0a0a0a] z-10 ${ event.severity === 'critical' ? 'bg-hostile' : event.severity === 'high' ? 'bg-accent-sunset' : event.severity === 'medium' ? 'bg-accent-breeze' : 'bg-accent-breeze' }`} />
            
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="text-body-mid font-normal">{event.time}</span>
                <span className={`font-normal tracking-tighter italic ${ event.severity === 'critical' ? 'text-hostile' : 'text-ink' }`}>{event.actor}</span>
              </div>
              <div className="text-ink/80 group-hover:text-ink transition-colors">
                {event.action}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-hairline opacity-50 flex justify-between italic">
        <span>Timeline resolution: 1m</span>
        <span>Source: Global Intel Aggregator</span>
      </div>
    </div>
  );
};

export default GlobalResponseTimeline;
