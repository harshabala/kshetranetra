'use client';
import React, { useEffect, useState } from 'react';

interface GaugeChartProps {
  value: number;
  max?: number;
  label: string;
  size?: number;
  color?: string;
  thresholds?: { green: number; amber: number; red: number };
}

export default function GaugeChart({ 
  value, 
  max = 100, 
  label, 
  size = 120, 
  color, 
  thresholds 
}: GaugeChartProps) {
  const [offset, setOffset] = useState(100);
  const radius = size * 0.4;
  const strokeWidth = size * 0.1;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min(Math.max(value / max, 0), 1);
  const strokeDashoffset = circumference - percentage * circumference;

  useEffect(() => {
    const timer = setTimeout(() => setOffset(strokeDashoffset), 100);
    return () => clearTimeout(timer);
  }, [strokeDashoffset]);

  const getColor = () => {
    if (color) return color;
    if (thresholds) {
      if (value >= thresholds.green) return '#00ff41';
      if (value >= thresholds.amber) return '#ffbf00';
      return '#ff0040';
    }
    return '#00e5ff';
  };

  const currentColor = getColor();

  return (
    <div className="flex flex-col items-center justify-center font-mono" style={{ width: size }}>
      <div className="relative" style={{ width: size, height: size }}>
        {/* Background Track */}
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={strokeWidth}
          />
          {/* Progress Arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={currentColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            style={{ 
              strokeDashoffset: offset,
              transition: 'stroke-dashoffset 1s ease-out, stroke 0.3s' 
            }}
            strokeLinecap="round"
          />
        </svg>
        
        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-normal text-ink italic tracking-tighter leading-none">
            {Math.round(value)}
          </span>
          <span className="text-[10px] text-body-mid font-normal uppercase">
            {max === 100 ? '%' : `/ ${max}`}
          </span>
        </div>
      </div>
      
      <div className="mt-2 text-[10px] font-normal text-body-mid uppercase tracking-caption-mono-sm text-center leading-tight">
        {label}
      </div>
    </div>
  );
}
