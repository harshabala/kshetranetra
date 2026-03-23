'use client';

import React, { useState, useEffect, useCallback } from 'react';
import WarRoom from '@/components/WarRoom';
import SimulationControls from '@/components/SimulationControls';

const DEMO_SCENARIO = {
  title: "Taiwan Strait Crisis 2027",
  terrain: "NAVAL/LITTORAL",
  weather: "CLEAR",
  time: "DAY",
  forces: {
    pla: "PLA (CHN)",
    coalition: "COALITION (USA, JPN, TWN)"
  }
};

const DEMO_TURNS = Array.from({ length: 10 }, (_, i) => ({
  turnNumber: i + 1,
  events: [
    { type: 'INTELLIGENCE', description: `Turn ${i + 1} initiated. Satellite reconnaissance updated along the strait.` },
    { type: 'MOVEMENT', description: `Task Force ${String.fromCharCode(65 + i)} repositioned near sector ${i + 1}A.` },
    { type: i % 3 === 0 ? 'ENGAGEMENT' : 'LOGISTICS', description: i % 3 === 0 ? 'Anti-ship missile systems locked on coalition vessels. Intercept maneuvers executed.' : 'Supply lines secured and fortified against electronic warfare.' }
  ]
}));

export default function WarRoomPage() {
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [turn, setTurn] = useState(0);

  const maxTurns = DEMO_TURNS.length;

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
    <div className="h-screen w-full flex flex-col bg-black overflow-hidden font-mono min-h-0">
      <head>
        <title>WAR ROOM</title>
      </head>
      
      <div className="flex-1 overflow-hidden min-h-0 border-b border-white/10">
        <WarRoom 
          scenario={DEMO_SCENARIO} 
          turns={DEMO_TURNS} 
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
    </div>
  );
}
