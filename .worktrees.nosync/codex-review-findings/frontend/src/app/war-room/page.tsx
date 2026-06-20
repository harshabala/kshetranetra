'use client';

import React, { useState, useEffect, useCallback } from 'react';
import PageWrapper from '@/components/PageWrapper';
import WarRoom from '@/components/WarRoom';
import SimulationControls from '@/components/SimulationControls';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_SCENARIO = {
  title: "Taiwan Strait Crisis 2027",
  terrain: "NAVAL/LITTORAL",
  weather: "CLEAR",
  time: "DAY",
  forces: {
    pla: "PLA (CHN)",
    coalition: "COALITION (USA, JPN, TWN)"
  }
};

const FALLBACK_TURNS = Array.from({ length: 10 }, (_, i) => ({
  turnNumber: i + 1,
  events: [
    { type: 'INTELLIGENCE', description: `Turn ${i + 1} initiated. Satellite reconnaissance updated along the strait.` },
    { type: 'MOVEMENT', description: `Task Force ${String.fromCharCode(65 + i)} repositioned near sector ${i + 1}A.` },
    { type: i % 3 === 0 ? 'ENGAGEMENT' : 'LOGISTICS', description: i % 3 === 0 ? 'Anti-ship missile systems locked on coalition vessels. Intercept maneuvers executed.' : 'Supply lines secured and fortified against electronic warfare.' }
  ]
}));

interface WarRoomData {
  scenario: typeof FALLBACK_SCENARIO;
  turns: typeof FALLBACK_TURNS;
}

const FALLBACK_WAR_ROOM: WarRoomData = {
  scenario: FALLBACK_SCENARIO,
  turns: FALLBACK_TURNS,
};

export default function WarRoomPage() {
  const { data: warRoomData, loading, error } = useApiData<WarRoomData>('/api/scenarios/active', FALLBACK_WAR_ROOM);
  const scenario = warRoomData?.scenario ?? FALLBACK_SCENARIO;
  const turns = warRoomData?.turns ?? FALLBACK_TURNS;

  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [turn, setTurn] = useState(0);

  const maxTurns = turns.length;

  const handleNextTurn = useCallback(() => {
    setTurn(t => {
      if (t >= maxTurns) {
        setIsRunning(false);
        return t;
      }
      return t + 1;
    });
  }, [maxTurns]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRunning) {
      interval = setInterval(handleNextTurn, 2000 / speed);
    }
    return () => clearInterval(interval);
  }, [isRunning, speed, handleNextTurn]);

  const handleStart = () => {
    if (turn >= maxTurns) setTurn(0);
    setIsRunning(true);
  };
  
  const handlePause = () => setIsRunning(false);
  
  const handleReset = () => {
    setIsRunning(false);
    setTurn(0);
  };

  const handleStepForward = () => {
    setIsRunning(false);
    handleNextTurn();
  };

  return (
    <PageWrapper title="WAR ROOM" subtitle="OPERATIONAL COMMAND & CONTROL // REAL-TIME SIMULATION">
      {loading && (
        <div className="text-center py-4">
          <div className="text-xs text-cyan-400 animate-pulse tracking-widest">LOADING SCENARIO DATA...</div>
        </div>
      )}

      {error && (
        <div className="text-center py-2">
          <div className="text-xs text-yellow-500 tracking-widest">USING DEMO SCENARIO // API: {error}</div>
        </div>
      )}

      <div className="flex flex-col h-[calc(100vh-12rem)] space-y-4">
        <WarRoom
          scenario={scenario}
          turns={turns}
          currentTurn={turn === 0 ? 1 : turn}
        />
      </div>
      
      <div className="h-auto shrink-0 z-10 bg-black">
        <SimulationControls
          isRunning={isRunning}
          speed={speed}
          turn={turn}
          maxTurns={maxTurns}
          onStart={handleStart}
          onPause={handlePause}
          onReset={handleReset}
          onSpeedChange={setSpeed}
          onStepForward={handleStepForward}
        />
      </div>
    </PageWrapper>
  );
}
