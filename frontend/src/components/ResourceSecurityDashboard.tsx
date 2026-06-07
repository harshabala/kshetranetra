'use client';

import React from 'react';

interface Resource {
  value?: number;
  unit?: string;
  days_coverage?: number;
  rank?: number;
  status?: string;
  primary_source?: string;
  global_share?: number;
  [key: string]: any;
}

interface CountryReserves {
  country: string;
  reserves: Record<string, Resource | string[] | undefined>;
  energy_independence_index: number;
  vulnerability_score: number;
}

interface Props {
  reserves: CountryReserves[];
}

const ResourceSecurityDashboard: React.FC<Props> = ({ reserves }) => {
  return (
    <div className="space-y-8 font-mono text-sm leading-none">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {reserves.map(r => (
          <div key={r.country} className="bg-[#111] border border-white/5 p-5 relative group hover:border-white/20 transition-all">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-black text-white italic tracking-tighter uppercase">{r.country}</h3>
                <div className="text-[10px] text-white/30 uppercase mt-1">Resource Health Profile</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-white/30 uppercase">Indep. Index</div>
                <div className={`text-xl font-bold ${r.energy_independence_index > 7 ? 'text-[#00ff41]' : r.energy_independence_index > 4 ? 'text-[#ffbf00]' : 'text-[#ff0040]'}`}>
                  {r.energy_independence_index.toFixed(1)}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {/* Vulnerability Meter */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px]">
                  <span className="text-white/40 uppercase">Vulnerability Score</span>
                  <span className="text-white font-bold">{r.vulnerability_score}/10</span>
                </div>
                <div className="h-1.5 w-full bg-white/5 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ${
                      r.vulnerability_score >= 7 ? 'bg-[#ff0040]' : 
                      r.vulnerability_score >= 4 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                    }`}
                    style={{ width: `${r.vulnerability_score * 10}%` }}
                  />
                </div>
              </div>

              {/* Reserves List */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                {Object.entries(r.reserves).slice(0, 3).map(([key, data]: [string, any]) => (
                  <div key={key} className="space-y-1">
                    <div className="text-[10px] text-[#00e5ff] uppercase truncate">{key.replace(/_/g, ' ')}</div>
                    {typeof data === 'object' && !Array.isArray(data) ? (
                      <div className="flex justify-between items-baseline">
                        <span className="text-lg font-bold text-white">
                          {data.value}{data.unit === 'capacity_ratio' ? '' : data.unit?.slice(0, 1).toUpperCase()}
                        </span>
                        {data.days_coverage && (
                          <span className="text-[10px] text-white/40">{data.days_coverage} DAYS COV.</span>
                        )}
                        {data.global_share && (
                          <span className="text-[10px] text-[#00ff41]">{Math.round(data.global_share * 100)}% GLOBAL</span>
                        )}
                      </div>
                    ) : Array.isArray(data) ? (
                      <div className="flex flex-wrap gap-1">
                        {data.map(item => (
                          <span key={item} className="text-[10px] text-white/60 bg-white/5 px-1">{item}</span>
                        ))}
                      </div>
                    ) : (
                      <div className="text-white font-bold">{data}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Chart */}
      <div className="p-6 border border-[#00e5ff]/20 bg-[#0d0f15]">
        <h4 className="text-xs font-bold text-white uppercase mb-6 tracking-widest leading-none">Energy Independence Matrix</h4>
        <div className="h-64 flex items-end gap-1">
          {reserves.map(r => (
            <div key={r.country} className="flex-grow flex flex-col items-center group">
              <div className="relative w-full flex justify-center">
                <div 
                  className="absolute bottom-0 w-full bg-[#00e5ff]/20 border-t border-[#00e5ff]/50 group-hover:bg-[#00e5ff]/40 transition-all"
                  style={{ height: `${r.energy_independence_index * 20}px` }}
                />
                <div className="absolute -top-6 text-[10px] font-bold text-[#00e5ff] opacity-0 group-hover:opacity-100 transition-opacity">
                  {r.energy_independence_index}
                </div>
              </div>
              <div className="text-[10px] text-white/40 mt-2 uppercase">{r.country}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ResourceSecurityDashboard;
