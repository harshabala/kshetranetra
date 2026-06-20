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
    <div className="w-full bg-slate-900 border-t border-white/10 p-4 text-slate-300 font-mono text-sm flex flex-col gap-2">
      {/* Progress Bar */}
      <div className="w-full h-1 bg-slate-800 rounded mx-auto overflow-hidden">
        <div 
          className={`h-full transition-all duration-300 ${status === 'COMPLETE' ? 'bg-cyan-500' : 'bg-green-500'}`}
          style={{ width: `${(turn / maxTurns) * 100}%` }}
        />
      </div>

      <div className="flex items-center justify-between mt-2">
        {/* Status Indicator & Turn */}
        <div className="flex items-center gap-6 w-1/4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${
              status === 'COMPLETE' ? 'bg-cyan-500 shadow-[0_0_8px_theme(colors.cyan.500)]' :
              status === 'RUNNING' ? 'bg-green-500 animate-pulse shadow-[0_0_8px_theme(colors.green.500)]' :
              status === 'PAUSED' ? 'bg-amber-500 animate-pulse' :
              'bg-amber-500/50'
            }`} />
            <span className={`font-bold ${
              status === 'COMPLETE' ? 'text-cyan-500' :
              status === 'RUNNING' ? 'text-green-500' :
              status === 'PAUSED' ? 'text-amber-500' :
              'text-amber-500/50'
            }`}>{status}</span>
          </div>
          <div className="text-lg md:text-xl tracking-widest font-bold text-slate-100 flex items-center bg-black/50 px-3 py-1 rounded border border-white/5">
            <span className="text-white/40 mr-2">TURN</span>
            <span className="text-cyan-400">{turn.toString().padStart(2, '0')}</span>
            <span className="text-white/40 mx-2">/</span>
            <span className="text-white/60">{maxTurns.toString().padStart(2, '0')}</span>
          </div>
        </div>

        {/* Main Controls */}
        <div className="flex items-center gap-4 justify-center w-1/2">
          <button
            onClick={handleReset}
            className={`px-4 py-2 text-xs md:text-sm border rounded font-bold tracking-widest transition-colors ${
              resetConfirm 
                ? 'border-red-500 text-red-500 bg-red-500/10' 
                : 'border-white/20 hover:border-white/40 hover:bg-white/5'
            }`}
          >
            {resetConfirm ? 'CONFIRM' : 'RESET'}
          </button>
          
          <button
            onClick={isRunning ? onPause : onStart}
            disabled={turn >= maxTurns}
            className={`w-16 h-16 rounded-full flex items-center justify-center border-2 transition-all ${
              isRunning 
                ? 'border-green-500 text-green-500 bg-green-500/10 shadow-[0_0_15px_theme(colors.green.500)] animate-pulse' 
                : 'border-white/30 text-white hover:border-cyan-400 hover:text-cyan-400 hover:bg-white/5'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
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
            className="px-4 py-2 text-xs md:text-sm border border-white/20 rounded font-bold tracking-widest hover:border-white/40 hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            STEP
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center justify-end w-1/4">
          <div className="flex bg-slate-950 rounded p-1 border border-white/10">
            {[0.5, 1, 2, 5].map(s => (
              <button
                key={s}
                onClick={() => onSpeedChange(s)}
                className={`px-3 py-1 text-xs font-bold rounded transition-all ${
                  speed === s 
                    ? 'bg-cyan-900 text-cyan-400 border border-cyan-500/50 shadow-[inset_0_0_8px_theme(colors.cyan.900)]' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                }`}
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
