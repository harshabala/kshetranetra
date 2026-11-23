'use client';

import React, { useState, useEffect } from 'react';

export default function StatusBar() {
  const [time, setTime] = useState(new Date());
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatMilitaryTime = (date: Date) => {
    const day = date.getDate().toString().padStart(2, '0');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');
    
    return `${day} ${month} ${year} ${hours}:${minutes}:${seconds}Z`;
  };

  return (
    <footer className="fixed bottom-0 left-0 right-0 h-8 bg-slate-950 border-t border-hairline flex items-center justify-between px-4 z-[50] font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
      
      {/* Left: System Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-body font-normal">KSHETRANETRA v1.0</span>
          <div className="flex items-center gap-1.5 ml-2 border-l border-hairline pl-4">
             <div className="h-1.5 w-1.5 rounded-full bg-accent-breeze animate-pulse"></div>
             <span className="text-accent-breeze font-normal">SYSTEM ONLINE</span>
          </div>
        </div>
        
        <div className="hidden sm:flex items-center gap-4 border-l border-hairline pl-4">
          <span className="flex gap-1">CPU <span className="text-body">12%</span></span>
          <span className="flex gap-1">MEM <span className="text-body">4.2/16GB</span></span>
        </div>
      </div>

      {/* Center: Military Clock */}
      <div className="absolute left-1/2 -translate-x-1/2 text-body font-normal tabular-nums">
        {formatMilitaryTime(time)}
      </div>

      {/* Right: Controls & User */}
      <div className="flex items-center gap-4 border-l border-hairline pl-4">
        
        {/* Theme Toggle */}
        <button 
          onClick={() => setIsDark(!isDark)}
          className="p-1 hover:text-accent-breeze transition-colors"
          title="Toggle Simulation HUD Theme"
        >
          {isDark ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 9H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M16.95 17.657l.707.707M7.636 6.364l.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>

        {/* User Profile Placeholder */}
        <div className="flex items-center gap-2 border-l border-hairline pl-4">
          <div className="text-right flex flex-col items-end leading-none">
             <span className="text-body font-normal mb-0.5">OPS_COMMANDER</span>
             <span className="text-[11px] text-cyan-700">L7_CLEARANCE</span>
          </div>
          <div className="h-5 w-5 rounded bg-slate-800 border border-hairline flex items-center justify-center overflow-hidden">
             <div className="w-full h-full bg-gradient-to-br from-cyan-900 to-slate-950 p-[2px]">
                <div className="w-full h-full bg-canvas-card rounded-sm flex items-center justify-center">
                  <span className="text-[11px] text-accent-breeze font-normal">KN</span>
                </div>
             </div>
          </div>
        </div>

      </div>

      {/* Decorative Scanline/Blur Overlay for HUD effect */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_2px,3px_100%]"></div>

    </footer>
  );
}
