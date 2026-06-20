'use client';

import React, { useState } from 'react';

export interface ForceData {
  country_code: string;
  army: number;
  navy: number;
  air_force: number;
  special_forces: number;
  reserves: number;
}

export interface ForceCompositionChartProps {
  forces: ForceData[];
}

export function ForceCompositionChart({ forces }: ForceCompositionChartProps) {
  const [tooltipData, setTooltipData] = useState<{
    visible: boolean;
    x: number;
    y: number;
    country: string;
    branch: string;
    value: number;
    color: string;
  }>({
    visible: false, x: 0, y: 0, country: '', branch: '', value: 0, color: ''
  });

  // Calculate totals and sort descending
  const sortedForces = [...forces].map(f => ({
    ...f,
    total: f.army + f.navy + f.air_force + f.special_forces + f.reserves
  })).sort((a, b) => b.total - a.total);

  // Determine scale
  const maxTotal = Math.max(...sortedForces.map(f => f.total), 1); // Avoid div 0
  
  // Format numbers nicely: 1,500,000 -> 1.5M
  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toString();
  };

  // Dimensions
  const ROW_HEIGHT = 40;
  const GAP = 15;
  const LABEL_WIDTH = 60;
  const X_AXIS_HEIGHT = 30;
  
  const width = '100%';
  const height = sortedForces.length * (ROW_HEIGHT + GAP) + X_AXIS_HEIGHT;
  
  // Legend Configuration
  const branches = [
    { key: 'army', label: 'Army', color: '#22c55e' }, // green-500
    { key: 'navy', label: 'Navy', color: '#3b82f6' }, // blue-500
    { key: 'air_force', label: 'Air Force', color: '#06b6d4' }, // cyan-500
    { key: 'special_forces', label: 'Special Forces', color: '#f43f5e' }, // rose-500
    { key: 'reserves', label: 'Reserves', color: '#f59e0b' }, // amber-500
  ] as const;

  const handleMouseEnter = (e: React.MouseEvent, country: string, branch: string, value: number, color: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltipData({
      visible: true,
      x: rect.x + rect.width / 2,
      y: rect.y - 10,
      country,
      branch,
      value,
      color
    });
  };

  const handleMouseLeave = () => {
    setTooltipData(prev => ({ ...prev, visible: false }));
  };

  // Pre-calculate scale ticks (e.g. 5 ticks)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(pct => maxTotal * pct);

  return (
    <div className="w-full bg-zinc-950 border border-cyan-900/40 p-6 rounded-xl font-sans text-cyan-50 shadow-2xl relative">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 border-b border-cyan-900/30 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-widest text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] uppercase">
            Force Composition
          </h2>
          <p className="text-xs text-zinc-500 font-mono mt-1">TOTAL PERSONNEL BY BRANCH</p>
        </div>
        
        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs font-mono">
          {branches.map(b => (
            <div key={b.key} className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm border border-black/20" style={{ backgroundColor: b.color }} />
              <span className="text-zinc-400 uppercase">{b.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="relative">
        {/* The SVG Chart */}
        <svg width="100%" height={height} className="overflow-visible block">
          {/* X-Axis Gridlines */}
          {ticks.map((tick, i) => (
            <g key={`grid-${i}`} className="text-zinc-700">
              <line 
                x1={`${LABEL_WIDTH + (tick / maxTotal) * 100 * 0.85}%`} 
                y1={0} 
                x2={`${LABEL_WIDTH + (tick / maxTotal) * 100 * 0.85}%`} 
                y2={height - X_AXIS_HEIGHT} 
                stroke="currentColor" 
                strokeWidth="1" 
                strokeDasharray="4 4"
                opacity={0.3}
              />
              <text 
                x={`${LABEL_WIDTH + (tick / maxTotal) * 100 * 0.85}%`} 
                y={height - 5}
                fill="#71717a" 
                fontSize="10" 
                fontFamily="monospace"
                textAnchor="middle"
              >
                {formatNumber(tick)}
              </text>
            </g>
          ))}

          {/* Rows */}
          {sortedForces.map((force, index) => {
            const y = index * (ROW_HEIGHT + GAP);
            let currentX = 0; // percentage of internal bar area

            return (
              <g key={force.country_code} transform={`translate(0, ${y})`}>
                {/* Y-Axis Label */}
                <text 
                  x={LABEL_WIDTH - 15} 
                  y={ROW_HEIGHT / 2 + 4} 
                  fill="#22d3ee" 
                  fontSize="12" 
                  fontFamily="monospace"
                  fontWeight="bold"
                  textAnchor="end"
                  className="drop-shadow-[0_0_5px_rgba(34,211,238,0.5)]"
                >
                  {force.country_code}
                </text>

                {/* SVG nesting for percentages */}
                <svg x={LABEL_WIDTH} y="0" width="85%" height={ROW_HEIGHT}>
                  {branches.map(branch => {
                    const value = force[branch.key as keyof ForceData] as number;
                    if (value === 0) return null;
                    
                    const widthPct = (value / maxTotal) * 100;
                    const xPos = currentX;
                    currentX += widthPct;

                    return (
                      <rect
                        key={branch.key}
                        x={`${xPos}%`}
                        y="0"
                        width={`${widthPct}%`}
                        height="100%"
                        fill={branch.color}
                        stroke="#09090b" // zinc-950 spacing
                        strokeWidth="2"
                        rx="2"
                        className="transition-all duration-300 hover:opacity-80 hover:stroke-cyan-300 cursor-crosshair"
                        onMouseEnter={(e) => handleMouseEnter(e, force.country_code, branch.label, value, branch.color)}
                        onMouseLeave={handleMouseLeave}
                      />
                    );
                  })}
                </svg>
                
                {/* Total label at the end of the bar */}
                <text 
                  x={`${LABEL_WIDTH + (force.total / maxTotal) * 100 * 0.85}%`} 
                  dx="10"
                  y={ROW_HEIGHT / 2 + 4} 
                  fill="#a1a1aa" 
                  fontSize="10" 
                  fontFamily="monospace"
                >
                  {formatNumber(force.total)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {tooltipData.visible && (
          <div 
            className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full mb-2 bg-zinc-900 border border-zinc-700 shadow-xl rounded p-3 min-w-[150px]"
            style={{ left: tooltipData.x, top: tooltipData.y }}
          >
            <div className="flex items-center justify-between mb-1 pb-1 border-b border-zinc-800">
              <span className="font-bold text-zinc-300 font-mono text-xs">{tooltipData.country}</span>
              <span className="text-[10px] uppercase text-zinc-500 ml-2" style={{color: tooltipData.color}}>{tooltipData.branch}</span>
            </div>
            <div className="flex justify-between items-baseline mt-2">
              <span className="text-zinc-400 text-xs">Personnel:</span>
              <span className="font-mono text-cyan-300 font-bold">{tooltipData.value.toLocaleString()}</span>
            </div>
            <div className="absolute left-1/2 bottom-0 -mb-1.5 -translate-x-1/2 w-3 h-3 bg-zinc-900 border-b border-r border-zinc-700 rotate-45" />
          </div>
        )}
      </div>
    </div>
  );
}
