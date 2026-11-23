'use client'

import React, { useState, useEffect } from 'react';

const ZONES = [
  { city: 'WASHINGTON DC', tz: 'America/New_York', label: 'EST' },
  { city: 'LONDON', tz: 'Europe/London', label: 'GMT' },
  { city: 'MOSCOW', tz: 'Europe/Moscow', label: 'MSK' },
  { city: 'NEW DELHI', tz: 'Asia/Kolkata', label: 'IST' },
  { city: 'BEIJING', tz: 'Asia/Shanghai', label: 'CST' },
  { city: 'TOKYO', tz: 'Asia/Tokyo', label: 'JST' },
  { city: 'SYDNEY', tz: 'Australia/Sydney', label: 'AEST' },
  { city: 'JERUSALEM', tz: 'Asia/Jerusalem', label: 'IST' },
];

export const WorldClock: React.FC = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="bg-canvas border border-hairline rounded-sm p-3 font-mono">
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        {ZONES.map(zone => {
          const local = new Date(now.toLocaleString('en-US', { timeZone: zone.tz }));
          const h = local.getHours();
          const m = local.getMinutes();
          const s = local.getSeconds();
          const isNight = h < 6 || h >= 20;
          const time24 = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
          const dateStr = local.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: zone.tz });

          // Clock hand angles
          const sAngle = s * 6;
          const mAngle = m * 6 + s * 0.1;
          const hAngle = (h % 12) * 30 + m * 0.5;

          return (
            <div key={zone.tz} className={`flex flex-col items-center shrink-0 px-2 py-1 rounded ${isNight ? 'bg-slate-950' : 'bg-canvas-soft'}`}>
              <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm truncate max-w-[80px]">{zone.city}</span>
              <svg width="44" height="44" viewBox="0 0 44 44" className="my-1">
                <circle cx="22" cy="22" r="20" fill="none" stroke={isNight ? '#1e293b' : '#334155'} strokeWidth="1" />
                {/* Hour markers */}
                {Array.from({ length: 12 }, (_, i) => {
                  const a = i * 30 * Math.PI / 180;
                  return <line key={i} x1={22 + 16 * Math.sin(a)} y1={22 - 16 * Math.cos(a)} x2={22 + 18 * Math.sin(a)} y2={22 - 18 * Math.cos(a)} stroke="#475569" strokeWidth="1" />;
                })}
                {/* Hour hand */}
                <line x1="22" y1="22" x2={22 + 10 * Math.sin(hAngle * Math.PI / 180)} y2={22 - 10 * Math.cos(hAngle * Math.PI / 180)} stroke="#e2e8f0" strokeWidth="1.5" strokeLinecap="round" />
                {/* Minute hand */}
                <line x1="22" y1="22" x2={22 + 14 * Math.sin(mAngle * Math.PI / 180)} y2={22 - 14 * Math.cos(mAngle * Math.PI / 180)} stroke="#94a3b8" strokeWidth="1" strokeLinecap="round" />
                {/* Second hand */}
                <line x1="22" y1="22" x2={22 + 16 * Math.sin(sAngle * Math.PI / 180)} y2={22 - 16 * Math.cos(sAngle * Math.PI / 180)} stroke="#ef4444" strokeWidth="0.5" />
                <circle cx="22" cy="22" r="1.5" fill="#ef4444" />
              </svg>
              <span className="text-[11px] font-normal text-ink tabular-nums">{time24}</span>
              <span className="text-[11px] text-body-mid">{dateStr}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
