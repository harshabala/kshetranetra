'use client';

import React from 'react';

export interface ForceData {
  side: string;
  branch: string;
  initial: number;
  casualties: number;
  destroyed_equipment: Array<{ name: string; count: number }>;
}

export interface CasualtyTrackerProps {
  forces: ForceData[];
}

export function CasualtyTracker({ forces }: CasualtyTrackerProps) {
  const blueForces = forces.filter(f => f.side.toUpperCase() === 'BLUE');
  const redForces = forces.filter(f => f.side.toUpperCase() === 'RED');

  const calculateTotals = (sideForces: ForceData[]) => {
    let totalInitial = 0;
    let totalCasualties = 0;
    
    sideForces.forEach(f => {
      totalInitial += f.initial;
      totalCasualties += f.casualties;
    });

    const attritionPct = totalInitial > 0 ? (totalCasualties / totalInitial) * 100 : 0;
    const remainingPct = 100 - attritionPct;

    let effectiveness = 'CRITICAL';
    if (remainingPct >= 90) effectiveness = 'OPTIMAL';
    else if (remainingPct >= 70) effectiveness = 'NOMINAL';
    else if (remainingPct >= 50) effectiveness = 'DEGRADED';

    return { totalInitial, totalCasualties, attritionPct, remainingPct, effectiveness };
  };

  const getAttritionColorClass = (pct: number, includeFlash: boolean = true) => {
    if (pct < 10) return 'text-emerald-400';
    if (pct < 30) return 'text-accent-sunset-soft';
    if (pct < 50) return 'text-rose-400';
    return includeFlash ? 'text-hostile animate-pulse font-normal' : 'text-hostile';
  };

  const getEffectivenessColorClass = (effect: string) => {
    switch (effect) {
      case 'OPTIMAL': return 'text-emerald-400 border-hairline/50 bg-emerald-950/30';
      case 'NOMINAL': return 'text-accent-sunset-soft border-accent-sunset/50 bg-amber-950/30';
      case 'DEGRADED': return 'text-rose-400 border-rose-500/50 bg-rose-950/30';
      case 'CRITICAL': return 'text-hostile border-red-600/50 bg-red-950/50 animate-pulse';
      default: return 'text-body-mid border-hairline bg-canvas-card';
    }
  };

  const getProgressBarColor = (attritionPct: number) => {
    if (attritionPct < 10) return 'bg-emerald-500';
    if (attritionPct < 30) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const renderForceColumn = (title: string, sideForces: ForceData[], themeColor: string) => {
    const totals = calculateTotals(sideForces);
    
    return (
      <div className="flex-1 flex flex-col gap-4">
        {/* Header */}
        <div className={`p-4 border-b-2 bg-canvas-card/50 ${themeColor === 'blue' ? 'border-hairline' : 'border-rose-500'}`}>
          <h2 className={`text-xl font-normal tracking-caption-mono-sm ${themeColor === 'blue' ? 'text-accent-breeze' : 'text-rose-400'}`}>
            {title}
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <span className="text-body-mid text-[10px] uppercase block">Combat Effectiveness</span>
              <div className={`mt-1 inline-block px-2 py-0.5 text-xs font-normal border ${getEffectivenessColorClass(totals.effectiveness)}`}>
                {totals.effectiveness}
              </div>
            </div>
            <div className="text-right">
              <span className="text-body-mid text-[10px] uppercase block">Total Attrition</span>
              <div className={`text-xl font-mono ${getAttritionColorClass(totals.attritionPct)}`}>
                {totals.attritionPct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        {/* Branches */}
        <div className="space-y-4 px-2">
          {sideForces.map((force, idx) => {
            const branchAttrition = force.initial > 0 ? (force.casualties / force.initial) * 100 : 0;
            const branchRemaining = 100 - branchAttrition;
            
            return (
              <div key={idx} className="bg-canvas-card/40 p-3 border border-cyan-900/30">
                <div className="flex justify-between items-end mb-2">
                  <span className="font-normal text-cyan-50">{force.branch.toUpperCase()}</span>
                  <div className="text-right text-xs font-mono">
                    <span className={getAttritionColorClass(branchAttrition, false)}>
                      -{force.casualties.toLocaleString()} 
                    </span>
                    <span className="text-body-mid ml-1">
                      / {force.initial.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full bg-zinc-800 overflow-hidden mb-3">
                  <div 
                    className={`h-full transition-all duration-1000 ${getProgressBarColor(branchAttrition)}`}
                    style={{ width: `${Math.max(0, branchRemaining)}%` }}
                  />
                </div>

                {/* Equipment Losses */}
                {force.destroyed_equipment.length > 0 && (
                  <div className="border-t border-hairline/50 pt-2 mt-2">
                    <span className="text-[10px] text-body-mid tracking-wider mb-2 block uppercase">Equipment Losses</span>
                    <div className="flex flex-wrap gap-2">
                      {force.destroyed_equipment.map((eq, i) => (
                        <div key={i} className="flex items-center text-xs bg-canvas border border-hairline overflow-hidden">
                          <span className="px-2 py-1 text-zinc-300">{eq.name}</span>
                          <span className="px-2 py-1 bg-red-950/40 text-rose-400 font-mono border-l border-hairline/50">
                            {eq.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="w-full bg-canvas p-4 md:p-6 border border-cyan-900/40 font-sans">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-cyan-900/30">
        <h1 className="text-2xl font-normal tracking-caption-mono-sm text-accent-breeze">
          CASUALTY TRACKER
        </h1>
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-400 bg-canvas-card/80 px-3 py-1.5 border border-hairline">
          <span className="w-2 h-2 bg-rose-500 animate-pulse" />
          LIVE ATTRITION INTEL
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 md:gap-8">
        {renderForceColumn('BLUE FORCE', blueForces, 'blue')}
        
        {/* Divider for desktop */}
        <div className="hidden md:block w-px bg-gradient-to-b from-transparent via-cyan-900/50 to-transparent" />
        
        {renderForceColumn('RED FORCE', redForces, 'red')}
      </div>
    </div>
  );
}
