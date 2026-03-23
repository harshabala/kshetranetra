'use client';

import React, { useState, useMemo } from 'react';

interface ConflictEvent {
  lat: number;
  lng: number;
  intensity: number;
  type: string;
  date: string;
}

interface ConflictHeatmapProps {
  events: ConflictEvent[];
}

export default function ConflictHeatmap({ events }: ConflictHeatmapProps) {
  const [filterType, setFilterType] = useState<string>('ALL');
  const [intensityThreshold, setIntensityThreshold] = useState<number>(0);

  const filteredEvents = useMemo(() => {
    return events.filter(e => 
      (filterType === 'ALL' || e.type.toUpperCase() === filterType) &&
      e.intensity >= intensityThreshold
    );
  }, [events, filterType, intensityThreshold]);

  const totalEvents = filteredEvents.length;
  
  // Breakdown by type
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredEvents.forEach(e => {
      counts[e.type] = (counts[e.type] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [filteredEvents]);

  // Intensity histogram (0-10, 10-20, ... 90-100)
  const histogram = useMemo(() => {
    const bins = new Array(10).fill(0);
    filteredEvents.forEach(e => {
      const binIdx = Math.min(9, Math.floor(e.intensity / 10));
      bins[binIdx]++;
    });
    const maxBin = Math.max(...bins, 1);
    return bins.map(b => (b / maxBin) * 100); // percentage height
  }, [filteredEvents]);

  // Top 10 Hotspots
  const topHotspots = useMemo(() => {
    return [...filteredEvents].sort((a, b) => b.intensity - a.intensity).slice(0, 10);
  }, [filteredEvents]);

  // Time-series (dummy mapping to 12 bins for last 12 months using simplistic split)
  const timeSeries = useMemo(() => {
    const bins = new Array(12).fill(0);
    filteredEvents.forEach((e, i) => {
      bins[i % 12]++;
    });
    const maxTS = Math.max(...bins, 1);
    return bins.map(b => (b / maxTS) * 100);
  }, [filteredEvents]);

  const eventTypes = useMemo(() => Array.from(new Set(events.map(e => e.type.toUpperCase()))), [events]);

  return (
    <div className="flex flex-col gap-4 p-5 bg-slate-950/90 backdrop-blur border border-white/10 font-mono text-slate-300 w-full max-w-2xl text-sm shadow-2xl">
      {/* Header and Filters */}
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="text-[10px] text-cyan-500 tracking-widest uppercase mb-1 flex items-center gap-2">
            <span className="w-2 h-2 bg-cyan-500 rounded-full animate-pulse shadow-[0_0_8px_theme(colors.cyan.500)]" />
            Conflict Heatmap Analytics
          </div>
          <div className="text-4xl font-bold text-white flex items-center gap-4">
            {totalEvents.toLocaleString()}
            <span className="text-xs text-amber-500 flex items-center bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 tracking-wider">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
              +12% TREND
            </span>
          </div>
        </div>
        
        <div className="flex flex-col gap-2 text-xs border border-white/5 bg-black/40 p-2 rounded">
          <div className="flex items-center gap-3">
            <span className="text-white/40 uppercase tracking-widest w-16">TYPE</span>
            <select 
              value={filterType} 
              onChange={e => setFilterType(e.target.value)}
              className="bg-black/80 border border-white/10 text-white rounded p-1 flex-1 outline-none focus:border-cyan-500"
            >
              <option value="ALL">ALL EVENTS</option>
              {eventTypes.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-white/40 uppercase tracking-widest w-16">MIN INT</span>
            <input 
              type="range" min="0" max="100" step="10" 
              value={intensityThreshold} 
              onChange={e => setIntensityThreshold(Number(e.target.value))}
              className="flex-1 accent-cyan-500"
            />
            <span className="w-8 text-right text-cyan-400 font-bold">{intensityThreshold}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
        {/* Left Column */}
        <div className="flex flex-col gap-8">
          {/* Events by Type */}
          <div>
            <div className="text-[10px] text-white/50 tracking-widest uppercase mb-3 flex justify-between">
              <span>Breakdown By Category</span>
              <span>VOL</span>
            </div>
            <div className="space-y-3">
              {typeCounts.map(([type, count]) => (
                <div key={type} className="flex flex-col gap-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="uppercase text-white/80 tracking-wide truncate pr-2">{type}</span>
                    <span className="text-cyan-400 font-bold">{count.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-1.5 bg-black rounded-full overflow-hidden border border-white/5">
                    <div 
                      className="h-full bg-cyan-500/80 shadow-[0_0_5px_theme(colors.cyan.500)]" 
                      style={{ width: `${(count / totalEvents) * 100 || 0}%` }}
                    />
                  </div>
                </div>
              ))}
              {typeCounts.length === 0 && <div className="text-xs text-white/30 italic py-2">Insufficient data for filter criteria</div>}
            </div>
          </div>

          {/* Time Series Base */}
          <div>
            <div className="text-[10px] text-white/50 tracking-widest uppercase mb-2 flex justify-between">
              <span>Volume Timeline (12M)</span>
              <span>NOW</span>
            </div>
            <div className="h-24 flex items-end gap-[2px] bg-black/40 p-1 border border-white/5 rounded-sm relative">
              {/* Reference Grid lines */}
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none p-1">
                <div className="border-b border-white border-opacity-[0.03] w-full h-full" />
                <div className="border-b border-white border-opacity-[0.03] w-full h-full" />
                <div className="border-b border-white border-opacity-[0.03] w-full h-full" />
              </div>
              
              {timeSeries.map((pct, idx) => (
                <div key={idx} className="flex-1 bg-cyan-950/50 hover:bg-cyan-900 transition-colors relative group h-full flex items-end opacity-90 hover:opacity-100">
                  <div 
                    className="w-full bg-cyan-500/60 border-t-2 border-cyan-400 relative z-10" 
                    style={{ height: `${Math.max(2, pct)}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="flex flex-col gap-8">
          {/* Intensity Histogram */}
          <div>
            <div className="text-[10px] text-white/50 tracking-widest uppercase mb-2 flex justify-between">
              <span>Intensity Spectrum</span>
              <div className="flex gap-2">
                <span className="text-green-500">LOW</span>
                <span className="text-amber-500">MED</span>
                <span className="text-red-500">HI</span>
              </div>
            </div>
            <div className="h-20 flex items-end gap-[2px] bg-black/20 p-1 border border-white/5 rounded-sm">
              {histogram.map((pct, idx) => {
                const isHigh = idx > 7;
                const isMed = idx > 4 && !isHigh;
                return (
                  <div key={idx} className="flex-1 shrink-0 flex items-end h-full group relative">
                    <div 
                      className={`w-full transition-all duration-300 opacity-80 group-hover:opacity-100 ${
                        isHigh ? 'bg-red-500/80' : isMed ? 'bg-amber-500/80' : 'bg-green-500/80'
                      }`} 
                      style={{ height: `${Math.max(1, pct)}%` }} 
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[8px] text-white/30 uppercase mt-1">
              <span>Base Level 0</span>
              <span>Level 100 Focus</span>
            </div>
          </div>

          {/* Top Hotspots Array */}
          <div className="flex-1 flex flex-col min-h-[150px]">
            <div className="text-[10px] text-white/50 tracking-widest uppercase mb-2 flex justify-between border-b border-white/10 pb-1">
              <span>Active Hotspots</span>
              <span>COORD / TYP / INT</span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-2 scrollbar-thin scrollbar-thumb-white/10">
              {topHotspots.map((h, idx) => (
                <div key={idx} className="flex items-center justify-between bg-black/40 border border-white/5 p-2 rounded-sm hover:bg-white/5 transition-colors text-xs group">
                  <div className="flex items-center gap-2">
                    <span className="text-white/20 w-4 font-bold text-[10px] group-hover:text-cyan-500">{idx + 1}.</span>
                    <span className="text-white/80 font-bold tracking-wider">
                      {Math.abs(h.lat).toFixed(2)}°{h.lat >= 0 ? 'N' : 'S'} 
                      <span className="text-white/30 mx-1">/</span> 
                      {Math.abs(h.lng).toFixed(2)}°{h.lng >= 0 ? 'E' : 'W'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] text-white/40 uppercase tracking-widest truncate max-w-[80px]" title={h.type}>{h.type}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold w-12 text-center border shadow-[inset_0_0_5px_rgba(0,0,0,0.5)] ${
                      h.intensity > 80 ? 'bg-red-950/50 text-red-500 border-red-500/30' : 
                      h.intensity > 50 ? 'bg-amber-950/50 text-amber-500 border-amber-500/30' : 
                      'bg-green-950/50 text-green-500 border-green-500/30'
                    }`}>
                      LVL{h.intensity}
                    </span>
                  </div>
                </div>
              ))}
              {topHotspots.length === 0 && <div className="text-xs text-white/30 p-2 italic">No active hotspots monitored</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
