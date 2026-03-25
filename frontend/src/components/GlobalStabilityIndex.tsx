'use client';

import React from 'react';

const regions = [
  { name: 'North America', score: 0.94, trend: 'stable' },
  { name: 'Western Europe', score: 0.88, trend: 'stable' },
  { name: 'Eastern Europe', score: 0.42, trend: 'declining' },
  { name: 'Middle East', score: 0.35, trend: 'volatile' },
  { name: 'South Asia', score: 0.58, trend: 'stable' },
  { name: 'East Asia', score: 0.65, trend: 'volatile' },
  { name: 'Sahel', score: 0.22, trend: 'collapsing' },
  { name: 'South America', score: 0.72, trend: 'stable' }
];

const GlobalStabilityIndex: React.FC = () => {
  return (
    <div className="font-mono text-sm uppercase space-y-6">
      <div className="flex justify-between items-end border-b border-white/10 pb-4">
        <div>
          <h3 className="text-xl font-black text-white italic tracking-tighter leading-none">Global Stability Index</h3>
          <p className="text-[10px] text-white/30 mt-1">Weighted Composite: Political, Economic, and Conflict Metrics</p>
        </div>
        <div className="text-right">
          <div className="text-[9px] text-white/40 uppercase">Global Mean</div>
          <div className="text-white text-xl font-bold font-mono">0.58</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {regions.map((region, i) => (
          <div key={i} className="p-4 border border-white/5 bg-[#111] space-y-4">
            <div className="flex justify-between items-start">
              <span className="text-[9px] text-white/30 font-black tracking-widest leading-none">{region.name}</span>
              <span className={`text-[8px] font-black ${
                region.trend === 'stable' ? 'text-[#00ff41]' :
                region.trend === 'volatile' ? 'text-[#ffbf00]' : 'text-[#ff0040]'
              }`}>
                {region.trend.toUpperCase()}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white tracking-tighter">{region.score}</span>
              <div className="flex-1 h-1.5 bg-white/5 mb-1.5 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${
                    region.score > 0.8 ? 'bg-[#00ff41]' :
                    region.score > 0.5 ? 'bg-[#ffbf00]' : 'bg-[#ff0040]'
                  }`}
                  style={{ width: `${region.score * 100}%` }}
                />
              </div>
            </div>

            <div className="flex gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(dot => (
                <div 
                  key={dot}
                  className={`h-1 flex-1 ${
                    dot <= region.score * 8 ? (
                      region.score > 0.8 ? 'bg-[#00ff41]/40' :
                      region.score > 0.5 ? 'bg-[#ffbf00]/40' : 'bg-[#ff0040]/40'
                    ) : 'bg-white/5'
                  }`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border border-[#ffbf00]/30 bg-[#ffbf00]/5 text-[9px] text-[#ffbf00] leading-relaxed italic normal-case">
        <span className="font-black block mb-1 uppercase tracking-widest leading-none text-[#ffbf00]">Analytic Synthesis</span>
        Regional volatility in the Sahel and Middle East is predominantly driven by non-state actor proliferation and resource scarcity. Stability in Western markets remains resilient but sensitive to trans-pacific logistics disruptions.
      </div>
    </div>
  );
};

export default GlobalStabilityIndex;
