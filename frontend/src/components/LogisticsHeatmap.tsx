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
      <div className="flex justify-between items-center border-b border-hairline pb-2">
        <span className="text-body-mid text-[11px] font-normal tracking-caption-mono-sm leading-none">Global Supply Base Surge Saturation</span>
        <span className="text-accent-breeze text-[11px]">Theater: Worldwide</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
        {bases.map(base => (
          <div 
            key={base.id} 
            className="p-3 border border-hairline bg-canvas-card space-y-3 group hover:border-white/20 transition-all"
          >
            <div className="text-[11px] text-body-mid truncate leading-none">{base.name}</div>
            
            <div className="flex justify-center items-center h-12">
              <div 
                className={`w-8 h-8 blur-md opacity-60 animate-pulse ${ base.surge_capacity >= 0.9 ? 'bg-hostile' : base.surge_capacity >= 0.7 ? 'bg-accent-sunset' : 'bg-accent-breeze' }`}
              />
              <div className="absolute text-[11px] font-normal text-ink">{Math.round(base.surge_capacity * 100)}%</div>
            </div>

            <div className={`text-[11px] text-center font-normal ${ base.surge_capacity >= 0.9 ? 'text-hostile' : 'text-body-mid' }`}>
              {base.surge_capacity >= 0.9 ? 'CRITICAL' : 'STABLE'}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 bg-white/5 border border-hairline flex items-center justify-between">
        <div className="text-[11px] text-body-mid italic normal-case">Heatmap reflects depletion rates relative to active sortie requirements. High-intensity theater operations will result in rapid saturation.</div>
        <div className="flex gap-4">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-accent-breeze" />
            <span className="text-[11px] text-body-mid">Surplus</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-accent-sunset" />
            <span className="text-[11px] text-body-mid">Moderate</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-hostile" />
            <span className="text-[11px] text-body-mid">Critical</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogisticsHeatmap;
