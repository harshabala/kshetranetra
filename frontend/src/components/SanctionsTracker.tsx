'use client';

import React, { useState, useMemo } from 'react';
import { colors } from '@/styles/hud-theme';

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
  UN: `bg-blue-500/10 text-blue-400 border-blue-500/30`,
  US: `bg-red-500/10 text-red-400 border-red-500/30`,
  EU: `bg-amber-500/10 text-amber-400 border-amber-500/30`, // Gold analog
  UK: `bg-purple-500/10 text-purple-400 border-purple-500/30`,
};

const TYPE_COLORS: Record<string, string> = {
  comprehensive: 'text-red-500',
  sectoral: 'text-orange-500',
  targeted: 'text-amber-500',
};

function getSeverityGradient(gdpImpact: number) {
  const absImpact = Math.abs(gdpImpact);
  if (absImpact >= 10) return 'from-red-950/40 to-slate-900/90 border-red-500/30';
  if (absImpact >= 3) return 'from-orange-950/40 to-slate-900/90 border-orange-500/30';
  return 'from-blue-950/40 to-slate-900/90 border-blue-500/30';
}

function Gauge({ value, label, max, color }: { value: number, label: string, max: number, color: string }) {
  const absValue = Math.abs(value);
  const percent = Math.min((absValue / max) * 100, 100);
  
  return (
    <div className="flex flex-col gap-1.5 w-full group">
      <div className="flex justify-between text-[10px] text-slate-500 uppercase tracking-widest font-bold group-hover:text-slate-300 transition-colors">
        <span>{label}</span>
        <span className={color}>{value}%</span>
      </div>
      <div className="h-2 w-full bg-slate-900/80 rounded-full overflow-hidden border border-white/5 p-[1px]">
        <div 
          className={`h-full rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(0,0,0,0.5)] ${color.replace('text-', 'bg-')}`} 
          style={{ width: `${percent}%` }} 
        />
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
    <div className="w-full flex flex-col gap-8 text-slate-300 font-mono">
      {/* Controls */}
      <div className="flex flex-wrap gap-6 items-center bg-slate-900/40 backdrop-blur-md p-6 border border-white/5 rounded-xl shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 left-0 w-1 h-full bg-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.5)]"></div>
        
        <div className="flex flex-col gap-2">
          <span className="text-[10px] text-cyan-500 uppercase tracking-widest font-black">IMPOSING BODY</span>
          <div className="flex gap-2">
            {['ALL', 'UN', 'US', 'EU', 'UK'].map(b => (
              <button
                key={b}
                onClick={() => setFilterBody(b)}
                className={`px-4 py-1.5 text-[10px] font-bold border rounded-md transition-all duration-300 hover:scale-105 active:scale-95 ${filterBody === b ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 'bg-slate-950/50 border-white/10 text-slate-500 hover:border-white/20 hover:text-slate-300'}`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <div className="hidden sm:block h-12 w-px bg-white/5"></div>

        <div className="flex flex-col gap-2">
          <span className="text-[10px] text-amber-500 uppercase tracking-widest font-black">SANCTION TYPE</span>
          <div className="flex gap-2">
            {['ALL', 'comprehensive', 'sectoral', 'targeted'].map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-4 py-1.5 text-[10px] font-bold border rounded-md transition-all duration-300 hover:scale-105 active:scale-95 uppercase ${filterType === t ? 'bg-amber-500/20 border-amber-500 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : 'bg-slate-950/50 border-white/10 text-slate-500 hover:border-white/20 hover:text-slate-300'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        
        <div className="ml-auto flex flex-col items-end gap-1">
          <span className="text-[10px] text-slate-500 tracking-[0.2em] font-bold">NETWORK STATUS</span>
          <span className="text-xs text-cyan-400 font-black animate-pulse">ACTIVE FEED // {filteredRegimes.length} REGIMES</span>
        </div>
      </div>

      {/* Regimes Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
        {filteredRegimes.map((regime, idx) => {
          const sortedBodies = [...regime.imposing_bodies].sort((a, b) => new Date(a.date_imposed).getTime() - new Date(b.date_imposed).getTime());
          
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
              style={{ animationDelay: `${idx * 100}ms` }}
              className={`flex flex-col bg-slate-900/40 border-t-2 ${getSeverityGradient(regime.impact_assessment.gdp_impact_percent)} border-x border-b rounded-lg p-6 relative group hover:bg-slate-900/60 transition-all duration-500 animate-in fade-in slide-in-from-bottom-4 shadow-2xl overflow-hidden`}
            >
              {/* Scanline Effect */}
              <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.02),rgba(0,255,0,0.01),rgba(0,0,255,0.02))] bg-[length:100%_2px,3px_100%] z-20 opacity-20" />
              
              <div className="flex justify-between items-start mb-6 z-10">
                <div className="flex flex-col gap-1">
                  <h3 className="text-4xl font-black italic tracking-tighter text-white group-hover:text-cyan-400 transition-colors duration-500 flex items-baseline gap-2">
                    {regime.target_country}
                    <span className="text-[10px] not-italic font-bold text-slate-500 tracking-widest uppercase">TERRITORY_ID</span>
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {regime.imposing_bodies.map((b, i) => (
                      <span key={i} className={`text-[9px] px-2 py-0.5 border rounded font-black tracking-widest ${BODY_COLORS[b.name]}`}>
                        {b.name}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end">
                   <div className="w-12 h-1 bg-white/10 mb-1"></div>
                   <div className="w-8 h-1 bg-white/5"></div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 z-10">
                <div className="flex flex-col gap-6">
                  <div>
                    <h4 className="text-[10px] text-cyan-500/70 uppercase tracking-[0.3em] font-black mb-4 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-ping"></span>
                      IMPACT_METRICS
                    </h4>
                    <div className="flex flex-col gap-5">
                      <Gauge value={regime.impact_assessment.gdp_impact_percent} label="GDP CONTRACT" max={10} color="text-red-500" />
                      <Gauge value={regime.impact_assessment.trade_reduction_percent} label="TRADE DEFICIT" max={100} color="text-orange-500" />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-[10px] text-slate-500 uppercase tracking-[0.3em] font-black mb-2">MILITARY_CAPABILITY</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-bold italic p-3 bg-black/30 border border-white/5 rounded italic">
                      " {regime.impact_assessment.defense_procurement_impact} "
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-6">
                  <div>
                    <h4 className="text-[10px] text-amber-500/70 uppercase tracking-[0.3em] font-black mb-4">SECTOR_RESTRICTIONS</h4>
                    <div className="flex flex-col gap-2.5 mt-2">
                      {Object.entries(sectorCounts).map(([sector, count]) => (
                        <div key={sector} className="flex flex-col gap-1 group/sector">
                           <div className="flex justify-between text-[9px] font-bold text-slate-500 group-hover/sector:text-slate-300 transition-colors">
                             <span className="uppercase">{sector}</span>
                             <span>CONCURRENCE: {count}</span>
                           </div>
                           <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden flex border border-white/5">
                             <div 
                               className="h-full bg-slate-500 group-hover/sector:bg-cyan-500 transition-all duration-500" 
                               style={{ width: `${(count / maxSector) * 100}%` }} 
                             />
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/5 pt-6 mt-auto z-10">
                <h4 className="text-[10px] text-slate-500 uppercase tracking-[0.3em] font-black mb-4">REGIME_TIMELINE</h4>
                <div className="flex flex-col gap-4 relative before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:bg-white/5">
                  {sortedBodies.map((b, i) => (
                    <div key={i} className="flex gap-4 relative z-10 group/item">
                      <div className={`w-3.5 h-3.5 rounded-full mt-1 border-2 bg-slate-950 flex-shrink-0 transition-transform group-hover/item:scale-125 shadow-lg ${b.name === 'US' ? 'border-red-500 shadow-red-500/20' : b.name === 'EU' ? 'border-amber-500 shadow-amber-500/20' : b.name === 'UN' ? 'border-blue-500 shadow-blue-500/20' : 'border-purple-500 shadow-purple-500/20'}`} />
                      <div className="flex flex-col gap-1.5 pb-4 last:pb-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-white">{b.date_imposed}</span>
                          <span className={`text-[10px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded ${BODY_COLORS[b.name]}`}>{b.name}</span>
                          <span className={`text-[10px] font-black uppercase tracking-widest ${TYPE_COLORS[b.type]}`}>// {b.type}</span>
                        </div>
                        <ul className="grid grid-cols-1 gap-1">
                          {b.key_measures.map((m, j) => (
                            <li key={j} className="text-[10px] text-slate-400 font-bold flex gap-2">
                              <span className="text-cyan-500">&gt;</span> {m}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Analysis */}
              <div className="border-t border-white/5 pt-6 mt-6 grid grid-cols-2 gap-8 z-10">
                <div className="flex flex-col gap-3">
                   <h4 className="text-[10px] text-red-500/70 uppercase tracking-[0.2em] font-black flex items-center gap-2">
                     <span className="w-1 h-3 bg-red-500"></span>
                     EVASION_VECTORS
                   </h4>
                   <div className="flex flex-wrap gap-1.5">
                     {regime.evasion_methods.map((method, idx) => (
                       <span key={idx} className="text-[9px] text-slate-400 bg-red-500/5 px-2 py-1 border border-red-500/10 rounded-sm font-bold hover:bg-red-500/10 transition-colors">
                         {method}
                       </span>
                     ))}
                   </div>
                </div>
                <div className="flex flex-col gap-3">
                   <h4 className="text-[10px] text-cyan-500/70 uppercase tracking-[0.2em] font-black flex items-center gap-2">
                     <span className="w-1 h-3 bg-cyan-500"></span>
                     ENFORCEMENT_GAPS
                   </h4>
                   <div className="flex flex-wrap gap-1.5">
                     {regime.enforcement_gaps.map((gap, idx) => (
                       <span key={idx} className="text-[9px] text-slate-400 bg-cyan-500/5 px-2 py-1 border border-cyan-500/10 rounded-sm font-bold hover:bg-cyan-500/10 transition-colors">
                         {gap}
                       </span>
                     ))}
                   </div>
                </div>
              </div>

              {/* Decorative Corner */}
              <div className="absolute top-0 right-0 w-24 h-24 pointer-events-none">
                 <div className="absolute top-4 right-4 w-4 h-[1px] bg-white/20"></div>
                 <div className="absolute top-4 right-4 w-[1px] h-4 bg-white/20"></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
