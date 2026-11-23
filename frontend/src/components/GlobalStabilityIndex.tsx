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
      <div className="flex justify-between items-end border-b border-hairline pb-4">
        <div>
          <h3 className="text-xl font-normal text-ink italic tracking-tighter leading-none">Global Stability Index</h3>
          <p className="text-[11px] text-body-mid mt-1">Weighted Composite: Political, Economic, and Conflict Metrics</p>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-body-mid uppercase">Global Mean</div>
          <div className="text-ink text-xl font-normal font-mono">0.58</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {regions.map((region, i) => (
          <div key={i} className="p-4 border border-hairline bg-canvas-card space-y-4">
            <div className="flex justify-between items-start">
              <span className="text-[11px] text-body-mid font-normal tracking-caption-mono-sm leading-none">{region.name}</span>
              <span className={`text-[11px] font-normal ${ region.trend === 'stable' ? 'text-accent-breeze' : region.trend === 'volatile' ? 'text-accent-sunset' : 'text-hostile' }`}>
                {region.trend.toUpperCase()}
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-normal text-ink tracking-tighter">{region.score}</span>
              <div className="flex-1 h-1.5 bg-white/5 mb-1.5 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-1000 ${ region.score > 0.8 ? 'bg-accent-breeze' : region.score > 0.5 ? 'bg-accent-sunset' : 'bg-hostile' }`}
                  style={{ width: `${region.score * 100}%` }}
                />
              </div>
            </div>

            <div className="flex gap-1">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(dot => (
                <div 
                  key={dot}
                  className={`h-1 flex-1 ${ dot <= region.score * 8 ? ( region.score > 0.8 ? 'bg-accent-breeze/40' : region.score > 0.5 ? 'bg-accent-sunset/40' : 'bg-hostile/40' ) : 'bg-white/5' }`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border border-hairline/30 bg-accent-sunset/5 text-[11px] text-accent-sunset leading-relaxed italic normal-case">
        <span className="font-normal block mb-1 uppercase tracking-caption-mono-sm leading-none text-accent-sunset">Analytic Synthesis</span>
        Regional volatility in the Sahel and Middle East is predominantly driven by non-state actor proliferation and resource scarcity. Stability in Western markets remains resilient but sensitive to trans-pacific logistics disruptions.
      </div>
    </div>
  );
};

export default GlobalStabilityIndex;
