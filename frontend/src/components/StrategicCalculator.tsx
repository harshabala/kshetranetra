'use client'

import React, { useState, useMemo } from 'react';
import { colors } from '@/lib/design-tokens';

interface CountryData {
  name: string;
  personnel: number;
  tanks: number;
  artillery: number;
  aircraft: number;
  naval: number;
  submarines: number;
  nukes: number;
  budget: number;
}

const GLOBAL_MILITARY_DB: Record<string, CountryData> = {
  USA: { name: "United States", personnel: 1328000, tanks: 5500, artillery: 1000, aircraft: 13200, naval: 480, submarines: 68, nukes: 5500, budget: 916 },
  CHN: { name: "China", personnel: 2035000, tanks: 5000, artillery: 3000, aircraft: 3300, naval: 370, submarines: 60, nukes: 500, budget: 296 },
  RUS: { name: "Russia", personnel: 1100000, tanks: 12500, artillery: 6000, aircraft: 4200, naval: 600, submarines: 65, nukes: 5580, budget: 109 },
  IND: { name: "India", personnel: 1450000, tanks: 4614, artillery: 3500, aircraft: 2210, naval: 295, submarines: 18, nukes: 164, budget: 83.6 },
  PAK: { name: "Pakistan", personnel: 651800, tanks: 3742, artillery: 1400, aircraft: 1434, naval: 114, submarines: 9, nukes: 170, budget: 8.5 },
  ISR: { name: "Israel", personnel: 169500, tanks: 2200, artillery: 650, aircraft: 612, naval: 67, submarines: 5, nukes: 90, budget: 24.4 },
  GBR: { name: "United Kingdom", personnel: 152400, tanks: 213, artillery: 120, aircraft: 664, naval: 73, submarines: 10, nukes: 225, budget: 74.9 },
  FRA: { name: "France", personnel: 203250, tanks: 222, artillery: 110, aircraft: 1057, naval: 121, submarines: 10, nukes: 290, budget: 61.3 },
  JPN: { name: "Japan", personnel: 247150, tanks: 1004, artillery: 480, aircraft: 1451, naval: 155, submarines: 22, nukes: 0, budget: 56.5 },
  KOR: { name: "South Korea", personnel: 500000, tanks: 2500, artillery: 3000, aircraft: 1581, naval: 170, submarines: 22, nukes: 0, budget: 48.0 }
};

export const StrategicCalculator = () => {
  const [sideA, setSideA] = useState<string[]>(['USA', 'GBR']);
  const [sideB, setSideB] = useState<string[]>(['RUS']);

  const calculateTotals = (countries: string[]) => {
    return countries.reduce((acc, code) => {
      const data = GLOBAL_MILITARY_DB[code];
      return {
        personnel: acc.personnel + data.personnel,
        tanks: acc.tanks + data.tanks,
        artillery: acc.artillery + data.artillery,
        aircraft: acc.aircraft + data.aircraft,
        naval: acc.naval + data.naval,
        submarines: acc.submarines + data.submarines,
        nukes: acc.nukes + data.nukes,
        budget: acc.budget + data.budget,
      };
    }, { personnel: 0, tanks: 0, artillery: 0, aircraft: 0, naval: 0, submarines: 0, nukes: 0, budget: 0 });
  };

  const statsA = useMemo(() => calculateTotals(sideA), [sideA]);
  const statsB = useMemo(() => calculateTotals(sideB), [sideB]);

  // Lanchester's Square Law Estimate (simplified)
  // Power = quality * (quantity ^ 2)
  // For this mock, we'll assume a composite force score
  const getPowerScore = (s: typeof statsA) => {
    const quantity = (s.personnel / 10000) + (s.tanks / 10) + (s.aircraft / 5) + (s.naval * 2);
    const qualityMultiplier = 1 + (s.budget / 500); // Higher budget = higher tech/training
    return qualityMultiplier * (quantity ** 1.5); // Using 1.5 for a 'diminishing returns' mass effect
  };

  const powerA = getPowerScore(statsA);
  const powerB = getPowerScore(statsB);
  const ratio = powerA / (powerA + powerB);

  return (
    <div className="flex flex-col w-full h-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden relative">
      <div
        className="absolute top-0 left-0 w-full h-1"
        style={{
          background: `linear-gradient(90deg, ${colors.accentBreeze} 0%, ${colors.accentBreeze} calc(${ratio * 100}%), ${colors.hostile} calc(${ratio * 100}%), ${colors.hostile} 100%)`,
        }}
      />
      
      <div className="grid grid-cols-2 flex-1 divide-x divide-hairline">
        {/* SIDE A */}
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-blue-900/50 pb-4">
            <h2 className="text-xl font-normal text-accent-breeze italic uppercase">Side Alpha</h2>
            <CountryMultiSelect selected={sideA} onAdd={(c) => setSideA([...sideA, c])} onRemove={(c) => setSideA(sideA.filter(x => x !== c))} />
          </div>
          <ForceStats stats={statsA} compareTo={statsB} color="blue" />
        </div>

        {/* SIDE B */}
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-red-900/50 pb-4">
            <h2 className="text-xl font-normal text-hostile italic uppercase">Side Bravo</h2>
            <CountryMultiSelect selected={sideB} onAdd={(c) => setSideB([...sideB, c])} onRemove={(c) => setSideB(sideB.filter(x => x !== c))} />
          </div>
          <ForceStats stats={statsB} compareTo={statsA} color="red" />
        </div>
      </div>

      {/* Outcome Bar */}
      <div className="bg-canvas-card/80 p-6 border-t border-hairline flex items-center justify-between relative">
        <div className="flex flex-col">
          <span className="text-[11px] text-body-mid uppercase font-normal">Projected Strategic Advantage</span>
          <div className={`text-2xl font-normal italic uppercase tracking-tighter ${ratio > 0.55 ? 'text-accent-breeze' : ratio < 0.45 ? 'text-hostile' : 'text-body'}`}>
            {ratio > 0.55 ? 'Side Alpha Advantage' : ratio < 0.45 ? 'Side Bravo Advantage' : 'Strategic Equilibrium'}
          </div>
        </div>

        <div className="flex gap-4 items-end">
          <div className="flex flex-col items-end">
             <span className="text-[11px] text-body-mid uppercase">Confidence</span>
             <span className="text-xs font-normal text-body">Low (Lanchester Model v1)</span>
          </div>
          <div className="text-4xl font-normal text-ink/10 select-none">ORBAT_CALC</div>
        </div>

        {/* Dynamic Glowing Separator */}
        <div 
          className="absolute top-0 left-0 h-0.5 bg-white transition-all duration-500" 
          style={{ left: `${ratio * 100}%`, width: '40px', marginLeft: '-20px' }} 
        />
      </div>
    </div>
  );
};

const ForceStats: React.FC<{ stats: any; compareTo: any; color: 'blue' | 'red' }> = ({ stats, compareTo, color }) => {
  const accent = color === 'blue' ? 'text-accent-breeze' : 'text-hostile';
  const barColor = color === 'blue' ? 'bg-blue-600' : 'bg-red-600';

  return (
    <div className="grid grid-cols-2 gap-4">
      <StatRow label="Active Military" value={stats.personnel} other={compareTo.personnel} format="k" div={1000} accent={accent} barColor={barColor} />
      <StatRow label="Armor (MBTs)" value={stats.tanks} other={compareTo.tanks} accent={accent} barColor={barColor} />
      <StatRow label="Fighter Aircraft" value={stats.aircraft} other={compareTo.aircraft} accent={accent} barColor={barColor} />
      <StatRow label="Naval Force" value={stats.naval} other={compareTo.naval} accent={accent} barColor={barColor} />
      <StatRow label="Submarines" value={stats.submarines} other={compareTo.submarines} accent={accent} barColor={barColor} />
      <StatRow label="Nuclear Arsenal" value={stats.nukes} other={compareTo.nukes} accent={accent} barColor={barColor} />
      <StatRow label="Defense Budget" value={stats.budget} other={compareTo.budget} prefix="$" suffix="B" accent={accent} barColor={barColor} />
    </div>
  );
};

const StatRow: React.FC<any> = ({ label, value, other, accent, barColor, format, div = 1, prefix = "", suffix = "" }) => {
  const total = value + other;
  const p = total === 0 ? 0 : (value / total) * 100;
  const displayVal = (value / div).toLocaleString();

  return (
    <div className="space-y-1.5 p-3 bg-canvas-card/20 rounded border border-hairline/50">
      <div className="flex justify-between items-baseline">
        <span className="text-[11px] text-body-mid uppercase font-normal tracking-tighter">{label}</span>
        <span className={`text-sm font-normal ${accent}`}>{prefix}{displayVal}{suffix}{format}</span>
      </div>
      <div className="h-1 bg-slate-950 rounded-full overflow-hidden">
        <div className={`h-full opacity-60 transition-all duration-500 ${barColor}`} style={{ width: `${p}%` }} />
      </div>
    </div>
  );
};

const CountryMultiSelect: React.FC<{ selected: string[]; onAdd: (c: string) => void; onRemove: (c: string) => void }> = ({ selected, onAdd, onRemove }) => (
  <div className="flex flex-wrap gap-1 items-center">
    {selected.map(c => (
      <span
        key={c}
        role="button"
        tabIndex={0}
        aria-label={`Remove ${c} from comparison`}
        onClick={() => onRemove(c)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onRemove(c);
          }
        }}
        className="cursor-pointer px-2 py-0.5 bg-slate-800 text-[11px] font-normal rounded border border-hairline hover:border-hostile transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
      >
        {c}
      </span>
    ))}
    <select 
      aria-label="Add country to comparison"
      className="bg-slate-950 border border-hairline text-[11px] px-1 py-0.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
      onChange={(e) => {
        if (e.target.value) onAdd(e.target.value);
        e.target.value = "";
      }}
    >
      <option value="">+ Add</option>
      {Object.keys(GLOBAL_MILITARY_DB).filter(k => !selected.includes(k)).map(k => (
        <option key={k} value={k}>{k}</option>
      ))}
    </select>
  </div>
);
