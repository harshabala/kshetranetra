'use client';

import React from 'react';

interface SupplyBase {
  id: string;
  name: string;
  location: string;
  type: string;
  surge_capacity: number;
}

interface Props {
  bases: SupplyBase[];
}

const LogisticsHeatmap: React.FC<Props> = ({ bases }) => {
  return (
    <div className="space-y-6 font-mono text-sm uppercase">
      <div className="flex justify-between items-center border-b border-white/5 pb-2">
        <span className="text-white/40 text-[10px] font-bold tracking-widest leading-none">Global Supply Base Surge Saturation</span>
        <span className="text-[#00e5ff] text-[9px]">Theater: Worldwide</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
        {bases.map(base => (
          <div 
            key={base.id} 
            className="p-3 border border-white/5 bg-[#111] space-y-3 group hover:border-white/20 transition-all"
          >
            <div className="text-[8px] text-white/30 truncate leading-none">{base.name}</div>
            
            <div className="flex justify-center items-center h-12">
              <div 
                className={`w-8 h-8 rounded-full blur-md opacity-60 animate-pulse ${
                  base.surge_capacity >= 0.9 ? 'bg-[#ff0040]' :
                  base.surge_capacity >= 0.7 ? 'bg-[#ffbf00]' : 'bg-[#00ff41]'
                }`}
              />
              <div className="absolute text-[10px] font-black text-white">{Math.round(base.surge_capacity * 100)}%</div>
            </div>

            <div className={`text-[8px] text-center font-bold ${
              base.surge_capacity >= 0.9 ? 'text-[#ff0040]' : 'text-white/40'
            }`}>
              {base.surge_capacity >= 0.9 ? 'CRITICAL' : 'STABLE'}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white/5 border border-white/10 flex items-center justify-between">
        <div className="text-[9px] text-white/30 italic normal-case">Heatmap reflects depletion rates relative to active sortie requirements. High-intensity theater operations will result in rapid saturation.</div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#00ff41] rounded-full" />
            <span className="text-[8px] text-white/40">Surplus</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#ffbf00] rounded-full" />
            <span className="text-[8px] text-white/40">Moderate</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-[#ff0040] rounded-full" />
            <span className="text-[8px] text-white/40">Critical</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogisticsHeatmap;
