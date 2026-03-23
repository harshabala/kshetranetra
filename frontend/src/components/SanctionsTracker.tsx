'use client';

import React, { useState, useMemo } from 'react';

export interface ImposingBody {
  name: "UN" | "US" | "EU" | "UK";
  type: "comprehensive" | "sectoral" | "targeted";
  sectors_affected: string[];
  key_measures: string[];
  date_imposed: string;
}

export interface ImpactAssessment {
  gdp_impact_percent: number;
  trade_reduction_percent: number;
  defense_procurement_impact: string;
}

export interface SanctionRegime {
  target_country: string;
  imposing_bodies: ImposingBody[];
  impact_assessment: ImpactAssessment;
  evasion_methods: string[];
  enforcement_gaps: string[];
}

interface SanctionsTrackerProps {
  regimes: SanctionRegime[];
}

const BODY_COLORS: Record<string, string> = {
  UN: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
  US: 'bg-red-500/20 text-red-400 border-red-500/50',
  EU: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
  UK: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
};

const TYPE_COLORS: Record<string, string> = {
  comprehensive: 'text-red-400',
  sectoral: 'text-orange-400',
  targeted: 'text-yellow-400',
};

function getSeverityGradient(gdpImpact: number) {
  if (gdpImpact <= -20) return 'from-red-950/80 to-slate-900/90 border-red-900/50';
  if (gdpImpact <= -5) return 'from-orange-950/80 to-slate-900/90 border-orange-900/50';
  return 'from-yellow-950/80 to-slate-900/90 border-yellow-900/50';
}

function Gauge({ value, label, min, max, color }: { value: number, label: string, min: number, max: number, color: string }) {
  const percent = Math.min(Math.max((Math.abs(value) - min) / (Math.abs(max) - min) * 100, 0), 100);
  
  return (
    <div className="flex flex-col gap-1 w-full">
      <div className="flex justify-between text-xs text-slate-400 uppercase tracking-widest">
        <span>{label}</span>
        <span className={color}>{value}%</span>
      </div>
      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
        <div className={`h-full bg-current ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export default function SanctionsTracker({ regimes }: SanctionsTrackerProps) {
  const [filterBody, setFilterBody] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');

  const filteredRegimes = useMemo(() => {
    return regimes.filter(r => {
      const hasBody = filterBody === 'ALL' || r.imposing_bodies.some(b => b.name === filterBody);
      const hasType = filterType === 'ALL' || r.imposing_bodies.some(b => b.type === filterType);
      return hasBody && hasType;
    });
  }, [regimes, filterBody, filterType]);

  return (
    <div className="w-full flex flex-col gap-6 text-slate-300 font-mono">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center bg-slate-900/50 p-4 border border-slate-800 rounded-lg relative before:absolute before:top-[-1px] before:left-[-1px] before:w-8 before:h-8 before:border-t-2 before:border-l-2 before:border-cyan-500">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 uppercase tracking-widest font-bold">Imposing Body</span>
          <div className="flex gap-2">
            {['ALL', 'UN', 'US', 'EU', 'UK'].map(b => (
              <button
                key={b}
                onClick={() => setFilterBody(b)}
                className={`px-3 py-1 text-xs border rounded transition-colors ${filterBody === b ? 'bg-cyan-900/40 border-cyan-500 text-cyan-400' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'}`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="w-px h-10 bg-slate-800 mx-2 hidden sm:block"></div>

        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-500 uppercase tracking-widest font-bold">Sanction Type</span>
          <div className="flex gap-2">
            {['ALL', 'comprehensive', 'sectoral', 'targeted'].map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-3 py-1 text-xs border rounded transition-colors uppercase ${filterType === t ? 'bg-cyan-900/40 border-cyan-500 text-cyan-400' : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        
        <div className="ml-auto text-xs text-slate-500">
          TRACKING {filteredRegimes.length} REGIMES
        </div>
      </div>

      {/* Regimes Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full">
        {filteredRegimes.map(regime => {
          const sortedBodies = [...regime.imposing_bodies].sort((a, b) => new Date(a.date_imposed).getTime() - new Date(b.date_imposed).getTime());
          
          // Count sectors
          const sectorCounts: Record<string, number> = {};
          regime.imposing_bodies.forEach(b => {
             b.sectors_affected.forEach(s => {
               sectorCounts[s] = (sectorCounts[s] || 0) + 1;
             });
          });
          const maxSector = Math.max(...Object.values(sectorCounts), 1);
          
          return (
            <div 
              key={regime.target_country} 
              className={`flex flex-col bg-gradient-to-br ${getSeverityGradient(regime.impact_assessment.gdp_impact_percent)} border rounded-lg p-5 relative overflow-hidden backdrop-blur-sm shadow-xl`}
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-current opacity-[0.03] rotate-45 transform translate-x-10 -translate-y-10 pointer-events-none" />
              
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-black tracking-tighter text-slate-100">{regime.target_country}</h3>
                  <div className="flex flex-wrap gap-1">
                    {regime.imposing_bodies.map((b, i) => (
                      <span key={i} className={`text-[10px] px-1.5 py-0.5 border rounded-sm font-bold tracking-wider ${BODY_COLORS[b.name]}`}>
                        {b.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="flex flex-col gap-4">
                  <div>
                    <h4 className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-800 pb-1">Economic Impact</h4>
                    <div className="flex flex-col gap-3 mt-3">
                      <Gauge value={regime.impact_assessment.gdp_impact_percent} label="GDP Impact" min={0} max={80} color="text-red-400" />
                      <Gauge value={regime.impact_assessment.trade_reduction_percent} label="Trade Reduction" min={0} max={100} color="text-orange-400" />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-800 pb-1">Defense Procurement</h4>
                    <p className="text-xs text-slate-400 leading-relaxed border-l-2 border-slate-700 pl-2">
                      {regime.impact_assessment.defense_procurement_impact}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <div>
                    <h4 className="text-[10px] text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-800 pb-1">Restricted Sectors</h4>
                    <div className="flex flex-col gap-1.5 mt-2">
                      {Object.entries(sectorCounts).map(([sector, count]) => (
                        <div key={sector} className="flex items-center gap-2">
                           <span className="text-[10px] text-slate-400 w-20 truncate">{sector}</span>
                           <div className="flex-1 h-3 bg-slate-900 rounded-sm overflow-hidden flex">
                             <div className="h-full bg-slate-600" style={{ width: `${(count / maxSector) * 100}%` }} />
                           </div>
                           <span className="text-[10px] text-slate-500 w-4 text-right">x{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 mt-auto">
                <h4 className="text-[10px] text-slate-500 uppercase tracking-widest mb-3">Timeline & Key Measures</h4>
                <div className="flex flex-col gap-3 relative before:absolute before:left-[5px] before:top-2 before:bottom-2 before:w-px before:bg-slate-800">
                  {sortedBodies.map((b, i) => (
                    <div key={i} className="flex gap-4 relative z-10">
                      <div className={`w-3 h-3 rounded-full mt-0.5 border-2 bg-slate-950 flex-shrink-0 ${b.name === 'US' ? 'border-red-500' : b.name === 'EU' ? 'border-yellow-500' : b.name === 'UN' ? 'border-blue-500' : 'border-purple-500'}`} />
                      <div className="flex flex-col gap-1 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-300">{b.date_imposed}</span>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500">{b.name}</span>
                          <span className={`text-[10px] uppercase font-bold ${TYPE_COLORS[b.type]}`}>• {b.type}</span>
                        </div>
                        <ul className="list-disc list-inside text-[11px] text-slate-400 leading-tight">
                          {b.key_measures.map((m, j) => (
                            <li key={j}>{m}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 mt-4 grid grid-cols-2 gap-4">
                <div>
                   <h4 className="text-[10px] text-amber-500/70 uppercase tracking-widest mb-1 flex items-center gap-1">
                     Evasion Tactics
                   </h4>
                   <ul className="text-[10px] text-slate-400 space-y-1">
                     {regime.evasion_methods.map((method, idx) => (
                       <li key={idx} className="flex gap-1.5"><span className="text-amber-700">▸</span> {method}</li>
                     ))}
                   </ul>
                </div>
                <div>
                   <h4 className="text-[10px] text-cyan-500/70 uppercase tracking-widest mb-1 flex items-center gap-1">
                     Enforcement Gaps
                   </h4>
                   <ul className="text-[10px] text-slate-400 space-y-1">
                     {regime.enforcement_gaps.map((gap, idx) => (
                       <li key={idx} className="flex gap-1.5"><span className="text-cyan-700">▸</span> {gap}</li>
                     ))}
                   </ul>
                </div>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
