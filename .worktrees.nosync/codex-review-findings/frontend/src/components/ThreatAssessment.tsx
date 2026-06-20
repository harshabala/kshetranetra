'use client'

import React from 'react';

interface ThreatData {
  region: string;
  overall_threat: 'LOW' | 'GUARDED' | 'ELEVATED' | 'HIGH' | 'SEVERE';
  conventional: number; nuclear: number; cyber: number; terrorism: number; economic: number;
  trend: 'increasing' | 'stable' | 'decreasing';
  key_drivers: string[];
  last_updated: string;
}

interface Props { assessments: ThreatData[]; }

const LEVEL_ORDER = ['LOW', 'GUARDED', 'ELEVATED', 'HIGH', 'SEVERE'] as const;
const LEVEL_COLORS: Record<string, { bg: string; border: string; text: string; fill: string }> = {
  LOW: { bg: 'bg-green-950/20', border: 'border-green-800', text: 'text-green-400', fill: '#22c55e' },
  GUARDED: { bg: 'bg-blue-950/20', border: 'border-blue-800', text: 'text-blue-400', fill: '#3b82f6' },
  ELEVATED: { bg: 'bg-yellow-950/20', border: 'border-yellow-800', text: 'text-yellow-400', fill: '#eab308' },
  HIGH: { bg: 'bg-orange-950/20', border: 'border-orange-800', text: 'text-orange-400', fill: '#f97316' },
  SEVERE: { bg: 'bg-red-950/20', border: 'border-red-800', text: 'text-red-400', fill: '#ef4444' },
};

const TREND_ARROWS: Record<string, { symbol: string; color: string }> = {
  increasing: { symbol: '↑', color: 'text-red-400' },
  stable: { symbol: '→', color: 'text-slate-400' },
  decreasing: { symbol: '↓', color: 'text-green-400' },
};

const SUBCATS = ['conventional', 'nuclear', 'cyber', 'terrorism', 'economic'] as const;

export const ThreatAssessment: React.FC<Props> = ({ assessments }) => {
  const globalLevel = assessments.reduce((highest, a) => {
    return LEVEL_ORDER.indexOf(a.overall_threat) > LEVEL_ORDER.indexOf(highest) ? a.overall_threat : highest;
  }, 'LOW' as typeof LEVEL_ORDER[number]);

  const gl = LEVEL_COLORS[globalLevel];

  return (
    <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono">
      {/* Global Threat Banner */}
      <div className={`p-3 ${gl.bg} border-b ${gl.border} flex items-center justify-between`}>
        <div>
          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Global Threat Level</span>
          <span className={`text-lg font-black ${gl.text} uppercase`}>{globalLevel}</span>
        </div>
        <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: gl.fill, boxShadow: `0 0 12px ${gl.fill}` }} />
      </div>

      {/* Regional Cards */}
      <div className="p-3 space-y-2">
        {assessments.map(a => {
          const lc = LEVEL_COLORS[a.overall_threat];
          const tr = TREND_ARROWS[a.trend];
          return (
            <div key={a.region} className={`p-2.5 border rounded ${lc.border} ${lc.bg}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-white uppercase">{a.region}</span>
                <div className="flex items-center gap-2">
                  <span className={`text-[8px] font-black ${lc.text} uppercase px-1.5 py-0.5 border rounded ${lc.border}`}>{a.overall_threat}</span>
                  <span className={`text-sm ${tr.color}`} title={a.trend}>{tr.symbol}</span>
                </div>
              </div>
              {/* Sub-category gauges */}
              <div className="grid grid-cols-5 gap-1 mb-2">
                {SUBCATS.map(cat => {
                  const val = a[cat];
                  const color = val >= 80 ? '#ef4444' : val >= 60 ? '#f97316' : val >= 40 ? '#eab308' : val >= 20 ? '#3b82f6' : '#22c55e';
                  return (
                    <div key={cat} className="text-center">
                      <div className="h-1 bg-slate-900 rounded-full overflow-hidden mb-0.5">
                        <div className="h-full rounded-full transition-all" style={{ width: `${val}%`, backgroundColor: color }} />
                      </div>
                      <span className="text-[6px] text-slate-600 uppercase">{cat.slice(0, 4)}</span>
                    </div>
                  );
                })}
              </div>
              {/* Key drivers */}
              <div className="flex flex-wrap gap-1">
                {a.key_drivers.slice(0, 3).map((d, i) => (
                  <span key={i} className="text-[7px] text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded">• {d}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
