'use client';

import React, { useEffect, useState } from 'react';

export default function LoadingScreen() {
  const [bootSequence, setBootSequence] = useState<string[]>([]);

  const bootMessages = [
    'INITIALIZING KSHETRANETRA DEFENSE SYSTEM v2.0',
    'ESTABLISHING SECURE COMMS CHANNEL...',
    'LOADING STRATEGIC DATABASE...',
    'CONNECTING TO GEOPOLITICAL INTELLIGENCE NETWORK...',
    'SYNCHRONIZING SATELLITE TELEMETRY...',
    'CALIBRATING PREDICTIVE ALGORITHMS...',
    'VERIFYING CLASSIFIED CLEARANCE...',
    'SYSTEM READY FOR OPERATION',
  ];

  useEffect(() => {
    let currentIndex = 0;
    const intervals: NodeJS.Timeout[] = [];

    const displayNextMessage = () => {
      if (currentIndex < bootMessages.length) {
        setBootSequence((prev) => [...prev, bootMessages[currentIndex]]);
        currentIndex++;
        intervals.push(setTimeout(displayNextMessage, 400 + Math.random() * 200));
      }
    };

    displayNextMessage();

    return () => {
      intervals.forEach((interval) => clearTimeout(interval));
    };
  }, []);

  return (
    <div className="w-full h-screen bg-black flex items-center justify-center font-mono relative overflow-hidden">
      {/* Scanlines effect */}
      <div className="absolute inset-0 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(0,255,65,0.03)_0px,rgba(0,255,65,0.03)_1px,transparent_1px,transparent_2px)] animate-pulse" />

      {/* Vignette effect */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.7)_100%)]" />

      <div className="relative z-10 max-w-2xl px-8">
        {/* Title */}
        <div className="text-center mb-12">
          <div className="text-3xl font-bold text-[#00ff41] tracking-widest mb-2 animate-pulse">
            ⚠ KSHETRANETRA ⚠
          </div>
          <div className="text-sm text-[#ffbf00] tracking-wider uppercase">
            DEFENSE INTELLIGENCE PLATFORM
          </div>
        </div>

        {/* Boot sequence */}
        <div className="bg-black border border-[#00ff41]/30 p-6 space-y-3 min-h-48">
          {bootSequence.map((msg, idx) => (
            <div
              key={idx}
              className="text-[#00ff41] text-sm leading-relaxed animate-fadeIn"
            >
              <span className="text-[#ffbf00]">{'>'}</span> {msg}
            </div>
          ))}

          {/* Blinking cursor */}
          {bootSequence.length < bootMessages.length && (
            <div className="flex items-center gap-2 text-[#00ff41]">
              <span>{'>'}</span>
              <span className="w-2 h-4 bg-[#00ff41] animate-pulse" />
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-6 border border-[#00ff41]/30 p-2 bg-black/50">
          <div
            className="h-1 bg-[#00ff41] transition-all duration-300"
            style={{
              width: `${(bootSequence.length / bootMessages.length) * 100}%`,
            }}
          />
        </div>

        <div className="mt-4 text-center text-[10px] text-[#00ff41]/50 tracking-widest">
          {Math.round((bootSequence.length / bootMessages.length) * 100)}% COMPLETE
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-in;
        }
      `}</style>
    </div>
  );
}
