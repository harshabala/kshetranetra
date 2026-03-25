'use client';

import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  message?: string;
  subtitle?: string;
}

const BOOT_SEQUENCE = [
  '[SYS] Kernel initialized',
  '[NET] Secure channel established',
  '[DB] Database connection verified',
  '[AUTH] Authentication module loaded',
  '[MAP] Geospatial engine ready',
  '[LLM] AI advisor connected',
  '[SAT] Satellite feed synchronized',
  '[C4ISR] Command systems online',
];

export default function LoadingScreen({
  message = 'INITIALIZING SYSTEMS',
  subtitle = 'Establishing secure connection...',
}: LoadingScreenProps) {
  const [dots, setDots] = useState('');
  const [scanLine, setScanLine] = useState(0);
  const [bootMessages, setBootMessages] = useState<string[]>([]);

  useEffect(() => {
    const dotInterval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 500);

    const scanInterval = setInterval(() => {
      setScanLine((prev) => (prev + 1) % 100);
    }, 30);

    BOOT_SEQUENCE.forEach((msg, i) => {
      setTimeout(() => {
        setBootMessages((prev) => [...prev, msg]);
      }, 300 + i * 400);
    });

    return () => {
      clearInterval(dotInterval);
      clearInterval(scanInterval);
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-[#0a0a0a] z-50 flex items-center justify-center font-mono overflow-hidden">
      <div
        className="absolute left-0 w-full h-[2px] bg-[#00ff41]/10 pointer-events-none"
        style={{ top: `${scanLine}%`, transition: 'top 0.03s linear' }}
      />
      <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-[#00ff41]/40" />
      <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-[#00ff41]/40" />
      <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-[#00ff41]/40" />
      <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-[#00ff41]/40" />
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#00ff41 1px, transparent 1px), linear-gradient(90deg, #00ff41 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="relative text-center space-y-8 max-w-lg px-8">
        <div className="mx-auto w-24 h-24 relative">
          <div className="absolute inset-0 border-2 border-[#00ff41]/20 rounded-full" />
          <div className="absolute inset-3 border border-[#00ff41]/15 rounded-full" />
          <div className="absolute inset-6 border border-[#00ff41]/10 rounded-full" />
          <div className="absolute inset-0 rounded-full overflow-hidden">
            <div className="w-full h-full animate-spin" style={{ animationDuration: '2s' }}>
              <div
                className="w-1/2 h-1/2 bg-gradient-to-br from-[#00ff41]/30 to-transparent"
                style={{ transformOrigin: 'bottom right' }}
              />
            </div>
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-2 h-2 bg-[#00ff41] rounded-full animate-pulse" />
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-black text-[#00ff41] tracking-[0.3em] uppercase">
            {message}
            {dots}
          </h1>
          <p className="text-xs text-white/30 mt-2 tracking-widest uppercase">{subtitle}</p>
        </div>

        <div className="w-full">
          <div className="h-1 bg-white/5 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#00ff41]/50 to-[#00ff41] rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (bootMessages.length / BOOT_SEQUENCE.length) * 100)}%` }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[9px] text-white/20">
              {bootMessages.length}/{BOOT_SEQUENCE.length} MODULES
            </span>
            <span className="text-[9px] text-[#00ff41]/50">
              {Math.round((bootMessages.length / BOOT_SEQUENCE.length) * 100)}%
            </span>
          </div>
        </div>

        <div className="text-left bg-black/40 border border-white/5 p-3 rounded max-h-40 overflow-y-auto">
          {bootMessages.map((msg, i) => (
            <div key={i} className="text-[10px] text-[#00ff41]/60 leading-relaxed">
              <span className="text-white/20 mr-2">{String(i + 1).padStart(2, '0')}</span>
              {msg}
            </div>
          ))}
          {bootMessages.length < BOOT_SEQUENCE.length && (
            <div className="text-[10px] text-[#ffbf00]/40 animate-pulse mt-1">&#9608;</div>
          )}
        </div>

        <div className="text-[8px] text-white/15 tracking-[0.5em] uppercase">
          KshetraNetra &bull; Geopolitical Intelligence Platform
        </div>
      </div>
    </div>
  );
}
