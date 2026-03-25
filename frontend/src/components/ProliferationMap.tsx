'use client';

import React from 'react';

interface Proliferator {
  id: string;
  entity: string;
  origin: string;
  primary_market: string;
  status: string;
  suspected_routes: string[];
  alert_level: 'Low' | 'Medium' | 'High' | 'Critical';
}

interface Props {
  proliferators: Proliferator[];
}

const ProliferationMap: React.FC<Props> = ({ proliferators }) => {
  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="flex justify-between items-center border-b border-white/10 pb-2">
        <span className="text-white/40 text-[10px] font-bold tracking-widest leading-none">Illicit Cargo Tracking // Sanctions Evasion</span>
        <span className="text-[#ff0040] text-[9px] animate-pulse font-black">UNOFFICIAL / INTEL ONLY</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {proliferators.map((p, i) => (
          <div key={i} className={`p-4 border bg-[#111] transition-all relative overflow-hidden ${
            p.alert_level === 'Critical' ? 'border-[#ff0040]/40 shadow-lg shadow-[#ff0040]/5' : 'border-white/5 hover:border-white/20'
          }`}>
            <div className="flex justify-between items-start mb-4">
              <div className="space-y-1">
                <div className="text-[9px] text-white/30 leading-none">Entity ID: {p.id}</div>
                <div className="text-lg font-black text-white italic tracking-tighter leading-none">{p.entity}</div>
              </div>
              <div className={`text-[8px] font-black px-1.5 py-0.5 border ${
                p.alert_level === 'Critical' ? 'text-[#ff0040] border-[#ff0040]/30' :
                p.alert_level === 'High' ? 'text-[#ffbf00] border-[#ffbf00]/30' : 'text-white/40 border-white/20'
              }`}>
                {p.alert_level.toUpperCase()}
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="text-[8px] text-white/40 leading-none">Origin Hub</div>
                  <div className="text-xs font-bold text-white">{p.origin}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-[8px] text-white/40 leading-none">Market Sector</div>
                  <div className="text-xs font-bold text-white">{p.primary_market}</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[8px] text-white/20 font-bold tracking-widest leading-none uppercase">Suspected Transit Routes</div>
                <div className="space-y-1">
                  {p.suspected_routes.map((route, r) => (
                    <div key={r} className="flex items-center gap-2 text-[10px] text-white/60">
                      <div className="w-1 h-1 bg-white/20 rotate-45" />
                      {route}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {p.alert_level === 'Critical' && (
              <div className="absolute top-0 right-0 p-1 pointer-events-none">
                <div className="text-[90px] font-black text-white/5 leading-none italic select-none">!</div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-4 bg-black/40 border border-white/5 flex items-center justify-between">
        <div className="text-[9px] text-white/20 italic normal-case">Network visualization based on AIS anomalies and satellite-based shipping discrepancy reports. Probability of cargo mis-declaration: 74-88%.</div>
        <div className="text-white/40 text-[9px] font-bold">SOURCE: TRANS-LOGISTICS MONITORING GROUP</div>
      </div>
    </div>
  );
};

export default ProliferationMap;
