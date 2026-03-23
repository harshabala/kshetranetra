'use client';

import React, { useEffect, useState } from 'react';

export interface ReadinessData {
  personnel: number;
  equipment: number;
  training: number;
  logistics: number;
  morale: number;
}

export interface MilitaryReadinessGaugeProps {
  country_code: string;
  readiness: ReadinessData;
}

const getColor = (val: number) => {
  if (val >= 80) return '#22c55e'; // green-500
  if (val >= 60) return '#f59e0b'; // amber-500
  if (val >= 40) return '#f97316'; // orange-500
  return '#ef4444'; // red-500
};

export function MilitaryReadinessGauge({ country_code, readiness }: MilitaryReadinessGaugeProps) {
  const [animatedProps, setAnimatedProps] = useState({
    personnel: 0,
    equipment: 0,
    training: 0,
    logistics: 0,
    morale: 0
  });

  const [overall, setOverall] = useState(0);

  useEffect(() => {
    // Animate values on mount over 1.5 seconds
    const duration = 1500;
    const fps = 60;
    const steps = duration / (1000 / fps);
    let currentStep = 0;

    const timer = setInterval(() => {
      currentStep++;
      const progress = Math.min(currentStep / steps, 1);
      // Ease out cubic
      const ease = 1 - Math.pow(1 - progress, 3);

      setAnimatedProps({
        personnel: readiness.personnel * ease,
        equipment: readiness.equipment * ease,
        training: readiness.training * ease,
        logistics: readiness.logistics * ease,
        morale: readiness.morale * ease,
      });

      const avg = (readiness.personnel + readiness.equipment + readiness.training + readiness.logistics + readiness.morale) / 5;
      setOverall(avg * ease);

      if (progress === 1) clearInterval(timer);
    }, 1000 / fps);

    return () => clearInterval(timer);
  }, [readiness]);

  const metrics = [
    { label: 'Personnel', value: animatedProps.personnel },
    { label: 'Equipment', value: animatedProps.equipment },
    { label: 'Training', value: animatedProps.training },
    { label: 'Logistics', value: animatedProps.logistics },
    { label: 'Morale', value: animatedProps.morale },
  ];

  // SVG Geometry Constants
  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 80;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;
  
  // 5 segments = 72 degrees each
  const totalAnglePerSegment = 72;
  const gapAngle = 6;
  const usableAngle = totalAnglePerSegment - gapAngle;
  
  const usableLength = (usableAngle / 360) * circumference;

  return (
    <div className="w-full max-w-sm mx-auto bg-zinc-950 border border-cyan-900/40 p-4 md:p-6 rounded-xl font-sans shadow-[0_0_20px_rgba(8,145,178,0.1)] flex flex-col items-center">
      <div className="w-full mb-4 text-center">
        <h2 className="text-xl font-bold tracking-widest text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] uppercase">
          Readiness Gauge
        </h2>
        <div className="text-xs text-zinc-500 font-mono mt-1 mt-2">
          OPERATIONAL CAPACITY [{country_code}]
        </div>
      </div>

      <div className="relative w-full aspect-square max-w-[260px] flex items-center justify-center">
        <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="overflow-visible drop-shadow-xl">
          {/* Background rings / tick marks could go here */}

          {metrics.map((m, index) => {
            // Angles
            const startAngle = -90 + (index * totalAnglePerSegment);
            // We rotate the circle by startAngle so its stroke starts there
            
            // Value Length
            const valLength = (m.value / 100) * usableLength;
            
            // Text positioning
            const midAngle = startAngle + (usableAngle / 2);
            const midAngleRad = (midAngle * Math.PI) / 180;
            // Place text at radius + 35
            const textR = radius + 35;
            const textX = cx + textR * Math.cos(midAngleRad);
            const textY = cy + textR * Math.sin(midAngleRad);

            return (
              <g key={m.label}>
                {/* Track (Background) */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke="#18181b" // zinc-900
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${usableLength} ${circumference - usableLength}`}
                  transform={`rotate(${startAngle} ${cx} ${cy})`}
                />
                
                {/* Track (Foreground/Value) */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="none"
                  stroke={getColor(m.value)}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${valLength} ${circumference - valLength}`}
                  strokeLinecap="round"
                  transform={`rotate(${startAngle} ${cx} ${cy})`}
                  className="transition-colors duration-300"
                />

                {/* Outer Label */}
                <text
                  x={textX}
                  y={textY}
                  fill="#a1a1aa" // zinc-400
                  fontSize="10"
                  fontFamily="monospace"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="uppercase tracking-widest"
                >
                  {m.label}
                </text>
                {/* Metric Value Label slightly offset */}
                <text
                  x={textX}
                  y={textY + 12}
                  fill={getColor(m.value)} // colored value
                  fontSize="12"
                  fontWeight="bold"
                  fontFamily="monospace"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {Math.round(m.value)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Center UI */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase mb-1">Overall</span>
          <span className="text-4xl font-bold font-mono tracking-tighter" style={{ color: getColor(overall) }}>
            {Math.round(overall)}
          </span>
          <span className="text-[10px] text-zinc-600 mt-1 font-mono">/ 100</span>
        </div>
      </div>
      
      {/* Legend / Key */}
      <div className="w-full mt-6 flex justify-center gap-4 text-[10px] font-mono uppercase text-zinc-500 border-t border-cyan-900/30 pt-4">
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> &gt;80</div>
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> 60-80</div>
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> 40-60</div>
        <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> &lt;40</div>
      </div>
    </div>
  );
}
