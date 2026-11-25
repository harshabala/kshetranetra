'use client';

import React, { useState, useEffect } from 'react';

interface SimulationControlsProps {
  isRunning: boolean;
  speed: number;
  turn: number;
  maxTurns: number;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onStepForward: () => void;
}

export default function SimulationControls({
  isRunning,
  speed,
  turn,
  maxTurns,
  onStart,
  onPause,
  onReset,
  onSpeedChange,
  onStepForward,
}: SimulationControlsProps) {
  const [resetConfirm, setResetConfirm] = useState(false);

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (resetConfirm) {
      timeout = setTimeout(() => setResetConfirm(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [resetConfirm]);

  const handleReset = () => {
    if (resetConfirm) {
      onReset();
      setResetConfirm(false);
    } else {
      setResetConfirm(true);
    }
  };

  const getStatusText = () => {
    if (turn >= maxTurns) return 'COMPLETE';
    if (isRunning) return 'RUNNING';
    if (turn > 0) return 'PAUSED';
    return 'STANDBY';
  };

  const status = getStatusText();

  return (
    <div className="w-full bg-canvas-card border-t border-hairline p-4 text-body font-mono text-sm flex flex-col gap-2">
      {/* Progress Bar */}
      <div className="w-full h-1 bg-slate-800 rounded mx-auto overflow-hidden">
        <div 
          className={`h-full transition-all duration-300 ${status === 'COMPLETE' ? 'bg-accent-breeze' : 'bg-accent-breeze'}`}
          style={{ width: `${(turn / maxTurns) * 100}%` }}
        />
      </div>

      <div className="flex items-center justify-between mt-2">
        {/* Status Indicator & Turn */}
        <div className="flex items-center gap-6 w-1/4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${ status === 'COMPLETE' ? 'bg-accent-breeze' : status === 'RUNNING' ? 'bg-accent-breeze animate-pulse' : status === 'PAUSED' ? 'bg-amber-500 animate-pulse' : 'bg-amber-500/50' }`} />
            <span className={`font-normal ${ status === 'COMPLETE' ? 'text-accent-breeze' : status === 'RUNNING' ? 'text-accent-breeze' : status === 'PAUSED' ? 'text-accent-sunset' : 'text-accent-sunset/50' }`}>{status}</span>
          </div>
          <div className="text-lg md:text-xl tracking-caption-mono-sm font-normal text-slate-100 flex items-center bg-canvas-soft/50 px-3 py-1 rounded border border-hairline">
            <span className="text-body-mid mr-2">TURN</span>
            <span className="text-accent-breeze">{turn.toString().padStart(2, '0')}</span>
            <span className="text-body-mid mx-2">/</span>
            <span className="text-ink/60">{maxTurns.toString().padStart(2, '0')}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div className="flex items-center gap-4 justify-center w-1/2">
          <button
            onClick={handleReset}
            className={`px-4 py-2 text-xs md:text-sm border rounded font-normal tracking-caption-mono-sm transition-colors ${ resetConfirm ? 'border-hostile text-hostile bg-hostile/10' : 'border-white/20 hover:border-white/40 hover:bg-canvas-soft' }`}
          >
            {resetConfirm ? 'CONFIRM' : 'RESET'}
          </button>
          
          <button
            onClick={isRunning ? onPause : onStart}
            disabled={turn >= maxTurns}
            aria-label={isRunning ? 'Pause simulation' : 'Start simulation'}
            className={`w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all ${ isRunning ? 'border-accent-breeze text-accent-breeze bg-accent-breeze/10 animate-pulse' : 'border-white/30 text-ink hover:border-accent-breeze hover:text-accent-breeze hover:bg-canvas-soft' } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isRunning ? (
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>
            ) : (
              <svg className="w-10 h-10 ml-1" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
            )}
          </button>

          <button
            onClick={onStepForward}
            disabled={isRunning || turn >= maxTurns}
            className="px-4 py-2 text-xs md:text-sm border border-white/20 rounded font-normal tracking-caption-mono-sm hover:border-white/40 hover:bg-canvas-soft disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            STEP
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center justify-end w-1/4">
          <div className="flex bg-slate-950 rounded p-1 border border-hairline">
            {[0.5, 1, 2, 5].map(s => (
              <button
                key={s}
                onClick={() => onSpeedChange(s)}
                className={`px-3 py-1 text-xs font-normal rounded transition-all ${ speed === s ? 'bg-canvas-soft text-accent-breeze border border-accent-breeze/50' : 'text-body hover:text-slate-200 hover:bg-canvas-soft border border-transparent' }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
