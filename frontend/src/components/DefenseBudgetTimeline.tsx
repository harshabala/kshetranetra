'use client';

import React, { useState, useMemo } from 'react';

export interface BudgetYear {
  year: number;
  budget_usd_billions: number;
  gdp_percent: number;
}

export interface CountryBudget {
  country_code: string;
  years: BudgetYear[];
}

export interface DefenseBudgetTimelineProps {
  data?: CountryBudget[];
}

const SAMPLE_DATA: CountryBudget[] = [
  {
    country_code: 'USA',
    years: [
      { year: 2015, budget_usd_billions: 596.0, gdp_percent: 3.3 },
      { year: 2016, budget_usd_billions: 600.0, gdp_percent: 3.2 },
      { year: 2017, budget_usd_billions: 605.8, gdp_percent: 3.1 },
      { year: 2018, budget_usd_billions: 648.8, gdp_percent: 3.2 },
      { year: 2019, budget_usd_billions: 732.0, gdp_percent: 3.4 },
      { year: 2020, budget_usd_billions: 778.2, gdp_percent: 3.7 },
      { year: 2021, budget_usd_billions: 801.0, gdp_percent: 3.5 },
      { year: 2022, budget_usd_billions: 877.0, gdp_percent: 3.5 },
      { year: 2023, budget_usd_billions: 916.0, gdp_percent: 3.4 },
      { year: 2024, budget_usd_billions: 886.0, gdp_percent: 3.2 },
      { year: 2025, budget_usd_billions: 895.0, gdp_percent: 3.2 },
    ]
  },
  {
    country_code: 'CHN',
    years: [
      { year: 2015, budget_usd_billions: 214.5, gdp_percent: 1.9 },
      { year: 2016, budget_usd_billions: 216.0, gdp_percent: 1.9 },
      { year: 2017, budget_usd_billions: 228.0, gdp_percent: 1.9 },
      { year: 2018, budget_usd_billions: 250.0, gdp_percent: 1.9 },
      { year: 2019, budget_usd_billions: 261.0, gdp_percent: 1.9 },
      { year: 2020, budget_usd_billions: 252.0, gdp_percent: 1.7 },
      { year: 2021, budget_usd_billions: 293.0, gdp_percent: 1.7 },
      { year: 2022, budget_usd_billions: 292.0, gdp_percent: 1.6 },
      { year: 2023, budget_usd_billions: 296.0, gdp_percent: 1.7 },
      { year: 2024, budget_usd_billions: 296.0, gdp_percent: 1.7 },
      { year: 2025, budget_usd_billions: 310.0, gdp_percent: 1.7 },
    ]
  },
  {
    country_code: 'RUS',
    years: [
      { year: 2015, budget_usd_billions: 66.4, gdp_percent: 4.8 },
      { year: 2016, budget_usd_billions: 69.2, gdp_percent: 5.4 },
      { year: 2017, budget_usd_billions: 66.3, gdp_percent: 4.2 },
      { year: 2018, budget_usd_billions: 61.4, gdp_percent: 3.7 },
      { year: 2019, budget_usd_billions: 65.1, gdp_percent: 3.8 },
      { year: 2020, budget_usd_billions: 61.7, gdp_percent: 4.3 },
      { year: 2021, budget_usd_billions: 65.9, gdp_percent: 4.1 },
      { year: 2022, budget_usd_billions: 86.4, gdp_percent: 4.1 },
      { year: 2023, budget_usd_billions: 109.0, gdp_percent: 5.9 },
      { year: 2024, budget_usd_billions: 115.0, gdp_percent: 6.0 },
      { year: 2025, budget_usd_billions: 140.0, gdp_percent: 7.1 },
    ]
  },
  {
    country_code: 'IND',
    years: [
      { year: 2015, budget_usd_billions: 51.3, gdp_percent: 2.4 },
      { year: 2016, budget_usd_billions: 56.6, gdp_percent: 2.5 },
      { year: 2017, budget_usd_billions: 64.6, gdp_percent: 2.5 },
      { year: 2018, budget_usd_billions: 66.5, gdp_percent: 2.4 },
      { year: 2019, budget_usd_billions: 71.1, gdp_percent: 2.4 },
      { year: 2020, budget_usd_billions: 72.9, gdp_percent: 2.9 },
      { year: 2021, budget_usd_billions: 76.6, gdp_percent: 2.7 },
      { year: 2022, budget_usd_billions: 81.4, gdp_percent: 2.4 },
      { year: 2023, budget_usd_billions: 75.0, gdp_percent: 2.1 },
      { year: 2024, budget_usd_billions: 75.0, gdp_percent: 2.1 },
      { year: 2025, budget_usd_billions: 78.0, gdp_percent: 2.1 },
    ]
  },
  {
    country_code: 'GBR',
    years: [
      { year: 2015, budget_usd_billions: 53.8, gdp_percent: 1.9 },
      { year: 2016, budget_usd_billions: 48.1, gdp_percent: 1.8 },
      { year: 2017, budget_usd_billions: 46.4, gdp_percent: 1.8 },
      { year: 2018, budget_usd_billions: 50.0, gdp_percent: 1.8 },
      { year: 2019, budget_usd_billions: 48.7, gdp_percent: 1.7 },
      { year: 2020, budget_usd_billions: 59.2, gdp_percent: 2.2 },
      { year: 2021, budget_usd_billions: 68.4, gdp_percent: 2.2 },
      { year: 2022, budget_usd_billions: 68.5, gdp_percent: 2.2 },
      { year: 2023, budget_usd_billions: 68.5, gdp_percent: 2.1 },
      { year: 2024, budget_usd_billions: 68.5, gdp_percent: 2.1 },
      { year: 2025, budget_usd_billions: 71.0, gdp_percent: 2.1 },
    ]
  },
  {
    country_code: 'FRA',
    years: [
      { year: 2015, budget_usd_billions: 43.6, gdp_percent: 1.8 },
      { year: 2016, budget_usd_billions: 47.3, gdp_percent: 1.9 },
      { year: 2017, budget_usd_billions: 46.1, gdp_percent: 1.8 },
      { year: 2018, budget_usd_billions: 53.8, gdp_percent: 1.9 },
      { year: 2019, budget_usd_billions: 50.1, gdp_percent: 1.8 },
      { year: 2020, budget_usd_billions: 52.7, gdp_percent: 2.0 },
      { year: 2021, budget_usd_billions: 56.6, gdp_percent: 1.9 },
      { year: 2022, budget_usd_billions: 53.6, gdp_percent: 1.9 },
      { year: 2023, budget_usd_billions: 47.0, gdp_percent: 1.7 },
      { year: 2024, budget_usd_billions: 47.0, gdp_percent: 1.7 },
      { year: 2025, budget_usd_billions: 51.0, gdp_percent: 1.8 },
    ]
  }
];

const COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6'];

export function DefenseBudgetTimeline({ data = SAMPLE_DATA }: DefenseBudgetTimelineProps) {
  const [metric, setMetric] = useState<'absolute' | 'gdp'>('absolute');
  const [hiddenLines, setHiddenLines] = useState<Set<string>>(new Set());
  const [hoverData, setHoverData] = useState<{ visible: boolean; x: number; y: number; year: number; stats: any[] }>({
    visible: false, x: 0, y: 0, year: 0, stats: []
  });

  const years = useMemo(() => {
    const ySet = new Set<number>();
    data.forEach(d => d.years.forEach(y => ySet.add(y.year)));
    return Array.from(ySet).sort((a, b) => a - b);
  }, [data]);

  const activeData = useMemo(() => data.filter(d => !hiddenLines.has(d.country_code)), [data, hiddenLines]);

  const yMax = useMemo(() => {
    let max = 0;
    activeData.forEach(d => {
      d.years.forEach(y => {
        const val = metric === 'absolute' ? y.budget_usd_billions : y.gdp_percent;
        if (val > max) max = val;
      });
    });
    // Scale up nicely
    const order = Math.pow(10, Math.floor(Math.log10(max)));
    return Math.ceil((max * 1.05) / order) * order;
  }, [activeData, metric]);

  const toggleLine = (country: string) => {
    setHiddenLines(prev => {
      const next = new Set(prev);
      if (next.has(country)) next.delete(country);
      else next.add(country);
      return next;
    });
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPos = e.clientX - rect.left;
    const pxPerYear = (rect.width - 60) / (Math.max(years.length - 1, 1));
    const yearIndex = Math.max(0, Math.min(years.length - 1, Math.round((xPos - 50) / pxPerYear)));
    const hoveredYear = years[yearIndex];
    
    // Find nearest actual year pos
    const exactX = 50 + yearIndex * pxPerYear;

    const stats = activeData.map((d, i) => {
      const yearData = d.years.find(y => y.year === hoveredYear);
      return yearData ? { country: d.country_code, val: metric === 'absolute' ? yearData.budget_usd_billions : yearData.gdp_percent, color: COLORS[i % COLORS.length] } : null;
    }).filter(Boolean).sort((a: any, b: any) => b.val - a.val);

    setHoverData({
      visible: true,
      x: exactX,
      y: Math.max(0, e.clientY - rect.top),
      year: hoveredYear,
      stats
    });
  };

  const getYPos = (val: number, h: number) => h - 30 - ((val / yMax) * (h - 50));

  return (
    <div className="w-full bg-zinc-950 border border-cyan-900/40 p-4 md:p-6 rounded-xl font-sans text-cyan-50 shadow-2xl flex flex-col h-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4 border-b border-cyan-900/30 pb-4 shrink-0">
        <div>
          <h2 className="text-xl font-bold tracking-widest text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)] uppercase">
            Defense Spending
          </h2>
          <p className="text-xs text-zinc-500 font-mono mt-1">HISTORICAL TIMELINE (2015-2025)</p>
        </div>
        
        <div className="flex gap-2 font-mono text-xs font-bold">
          <button 
            onClick={() => setMetric('absolute')}
            className={`px-3 py-1.5 rounded transition-colors ${metric === 'absolute' ? 'bg-cyan-900 text-cyan-300 border border-cyan-500/50' : 'bg-zinc-900 text-zinc-500 hover:text-cyan-400 border border-zinc-800'}`}
          >
            ABSOLUTE ($B)
          </button>
          <button 
            onClick={() => setMetric('gdp')}
            className={`px-3 py-1.5 rounded transition-colors ${metric === 'gdp' ? 'bg-cyan-900 text-cyan-300 border border-cyan-500/50' : 'bg-zinc-900 text-zinc-500 hover:text-cyan-400 border border-zinc-800'}`}
          >
            GDP %
          </button>
        </div>
      </div>

      <div className="flex-1 relative w-full overflow-hidden min-h-[300px]">
        {/* SVG Viewport */}
        <svg 
          className="w-full h-full text-white/5 cursor-crosshair overflow-visible" 
          preserveAspectRatio="none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverData(prev => ({...prev, visible: false}))}
        >
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map(pct => {
            const val = yMax * pct;
            return (
              <g key={`ygrid-${pct}`}>
                <line x1="50" y1="calc(100% - 30px)" x2="100%" y2="calc(100% - 30px)" stroke="currentColor" strokeWidth="1" transform={`translate(0, -${pct * 100 * 0.85}%)`} />
                <text x="40" y="calc(100% - 30px)" transform={`translate(0, -${pct * 100 * 0.85}%)`} fill="#71717a" fontSize="10" fontFamily="monospace" textAnchor="end" dominantBaseline="middle">
                  {val.toFixed(metric === 'gdp' ? 1 : 0)}
                </text>
              </g>
            );
          })}

          {/* X axis years */}
          {years.map((y, i) => (
             <text 
               key={`xgrid-${y}`} 
               x={`calc(50px + ${i} * calc(100% - 60px) / ${Math.max(years.length - 1, 1)})`} 
               y="calc(100% - 10px)" 
               fill="#71717a" 
               fontSize="10" 
               fontFamily="monospace" 
               textAnchor="middle"
             >
               '{y.toString().slice(-2)}
             </text>
          ))}

          {/* Lines */}
          {data.map((countryData, i) => {
            if (hiddenLines.has(countryData.country_code)) return null;
            
            const color = COLORS[i % COLORS.length];
            const pts = countryData.years.map(yData => {
               const yearIdx = years.indexOf(yData.year);
               const val = metric === 'absolute' ? yData.budget_usd_billions : yData.gdp_percent;
               return `calc(50px + ${yearIdx} * calc(100% - 60px) / ${Math.max(years.length - 1, 1)}),calc(100% - 30px - (${val} / ${yMax || 1}) * calc(100% - 50px))`;
            }).join(' ');

            return (
              <polyline 
                key={countryData.country_code} 
                points={pts} 
                fill="none" 
                stroke={color} 
                strokeWidth="3" 
                strokeLinejoin="round" 
                strokeLinecap="round"
                className="transition-all duration-500 drop-shadow-[0_0_5px_rgba(255,255,255,0.2)]"
                opacity={hoverData.visible ? 0.3 : 1}
              />
            );
          })}

          {/* Hover Overlay */}
          {hoverData.visible && (
             <>
               <line 
                 x1={hoverData.x} y1="20" x2={hoverData.x} y2="calc(100% - 30px)" 
                 stroke="#22d3ee" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" 
               />
               
               {/* Points */}
               {data.map((countryData, i) => {
                  if (hiddenLines.has(countryData.country_code)) return null;
                  const yData = countryData.years.find(y => y.year === hoverData.year);
                  if (!yData) return null;
                  
                  const val = metric === 'absolute' ? yData.budget_usd_billions : yData.gdp_percent;
                  return (
                    <circle 
                      key={`pt-${countryData.country_code}`}
                      cx={hoverData.x}
                      cy={`calc(100% - 30px - (${val} / ${yMax || 1}) * calc(100% - 50px))`}
                      r="4"
                      fill={COLORS[i % COLORS.length]}
                      stroke="#18181b"
                      strokeWidth="2"
                    />
                  );
               })}
             </>
          )}
        </svg>

        {/* Hover Tooltip HTML Layer */}
        {hoverData.visible && (
          <div 
            className="absolute z-10 pointer-events-none bg-zinc-900 border border-cyan-900/50 shadow-xl rounded p-3 min-w-[120px] transition-all duration-75"
            style={{ 
              left: hoverData.x > 150 ? hoverData.x - 130 : hoverData.x + 10, 
              top: Math.max(10, Math.min(hoverData.y - 50, 200)) 
            }}
          >
            <div className="font-bold text-cyan-400 font-mono text-xs mb-2 border-b border-cyan-900/50 pb-1">{hoverData.year}</div>
            <div className="space-y-1">
               {hoverData.stats.map((s, i) => (
                 <div key={i} className="flex justify-between items-center text-xs font-mono">
                   <div className="flex items-center gap-1.5">
                     <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                     <span className="text-zinc-300">{s.country}</span>
                   </div>
                   <span className="text-zinc-100 font-bold ml-4">
                     {metric === 'absolute' ? `$${s.val.toFixed(1)}B` : `${s.val.toFixed(1)}%`}
                   </span>
                 </div>
               ))}
            </div>
          </div>
        )}
      </div>

      {/* Legend / Toggles */}
      <div className="mt-6 pt-4 border-t border-cyan-900/30 flex flex-wrap gap-3 shrink-0">
         {data.map((d, i) => {
           const color = COLORS[i % COLORS.length];
           const hidden = hiddenLines.has(d.country_code);
           return (
             <button 
               key={d.country_code}
               onClick={() => toggleLine(d.country_code)}
               className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs font-mono transition-colors border ${hidden ? 'bg-zinc-900/50 text-zinc-500 border-zinc-800 hover:border-zinc-600' : 'bg-zinc-900 text-zinc-200 border-zinc-700 shadow-sm'}`}
             >
               <span className={`w-3 h-0.5 rounded-full ${hidden ? 'bg-zinc-600' : ''}`} style={{ backgroundColor: hidden ? undefined : color }} />
               {d.country_code}
             </button>
           );
         })}
      </div>
    </div>
  );
}
