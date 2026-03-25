'use client';
import React, { useEffect, useState } from 'react';

interface BarData {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarData[];
  maxValue?: number;
  height?: number;
  showValues?: boolean;
  formatValue?: (v: number) => string;
}

export default function BarChart({ 
  data, 
  maxValue, 
  showValues = true, 
  formatValue = (v) => v.toString() 
}: BarChartProps) {
  const [widths, setWidths] = useState<number[]>(data.map(() => 0));
  const max = maxValue || Math.max(...data.map(d => d.value), 1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setWidths(data.map(d => (d.value / max) * 100));
    }, 100);
    return () => clearTimeout(timer);
  }, [data, max]);

  return (
    <div className="w-full space-y-3 font-mono">
      {data.map((item, i) => (
        <div key={i} className="group">
          <div className="flex justify-between items-end mb-1 px-1">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider group-hover:text-white transition-colors">
              {item.label}
            </span>
            {showValues && (
              <span className="text-[10px] text-white font-black italic tracking-tighter">
                {formatValue(item.value)}
              </span>
            )}
          </div>
          <div className="h-[12px] w-full bg-white/[0.03] border border-white/5 relative overflow-hidden">
            <div 
              className="h-full transition-all duration-1000 ease-out"
              style={{ 
                width: `${widths[i]}%`,
                backgroundColor: item.color || '#00ff41',
                boxShadow: item.color ? `0 0 10px ${item.color}44` : '0 0 10px #00ff4144'
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
