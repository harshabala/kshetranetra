'use client';

import React from 'react';

interface Event {
  time: string;
  actor: string;
  action: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

const events: Event[] = [
  { time: '04:00Z', actor: 'NATO', action: 'Baltic Air Policing Scramble', severity: 'medium' },
  { time: '05:12Z', actor: 'CN', action: 'South China Sea Drills Initiated', severity: 'high' },
  { time: '05:45Z', actor: 'RU', action: 'Zapad-24 Mobilization Alpha', severity: 'critical' },
  { time: '06:30Z', actor: 'US', action: 'Carrier Strike Group 2 Transit', severity: 'medium' },
  { time: '07:15Z', actor: 'UN', action: 'Emergency Security Council Call', severity: 'low' },
  { time: '08:00Z', actor: 'IL', action: 'Northern Border Alert Level 4', severity: 'critical' }
];

const GlobalResponseTimeline: React.FC = () => {
  return (
    <div className="font-mono text-[10px] space-y-4 uppercase">
      <div className="flex justify-between items-center border-b border-white/10 pb-2">
        <span className="text-white/40 font-bold tracking-[0.2em]">Operational Timeline // T-Minus 24H</span>
        <span className="text-[#00ff41] font-black">SYNC_ON // REAL_TIME</span>
      </div>

      <div className="relative pl-4 space-y-6 before:absolute before:left-0 before:top-0 before:bottom-0 before:w-px before:bg-white/10">
        {events.map((event, i) => (
          <div key={i} className="relative group">
            <div className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border border-[#0a0a0a] z-10 ${
              event.severity === 'critical' ? 'bg-[#ff0040]' :
              event.severity === 'high' ? 'bg-[#ffbf00]' :
              event.severity === 'medium' ? 'bg-[#00e5ff]' : 'bg-[#00ff41]'
            }`} />
            
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <span className="text-white/40 font-bold">{event.time}</span>
                <span className={`font-black tracking-tighter italic ${
                  event.severity === 'critical' ? 'text-[#ff0040]' : 'text-white'
                }`}>{event.actor}</span>
              </div>
              <div className="text-white/80 group-hover:text-white transition-colors">
                {event.action}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-white/5 opacity-50 flex justify-between italic">
        <span>Timeline resolution: 1m</span>
        <span>Source: Global Intel Aggregator</span>
      </div>
    </div>
  );
};

export default GlobalResponseTimeline;
