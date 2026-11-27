'use client';

import React, { useState } from 'react';

interface Route {
  from: string;
  mode: string;
  latency_days: number;
}

interface Hub {
  region: string;
  primary_hub: string;
  throughput_index: number;
  routes: Route[];
}

interface Props {
  hubs: Hub[];
}

const SupplyChainGraph: React.FC<Props> = ({ hubs }) => {
  const [activeRegion, setActiveRegion] = useState<Hub | null>(null);

  return (
    <div className="space-y-6 font-mono text-sm leading-none">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {hubs.map(hub => (
          <div 
            key={hub.region}
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${hub.region} supply chain hub`}
            onClick={() => setActiveRegion(hub)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveRegion(hub);
              }
            }}
            className={`p-4 border cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${ activeRegion?.region === hub.region ? 'border-hairline bg-accent-breeze/10' : 'border-hairline bg-canvas-card hover:border-white/20' }`}
          >
            <div className="flex justify-between items-start mb-4">
              <span className="text-[11px] text-body-mid uppercase tracking-caption-mono-sm leading-none font-normal">{hub.region} THEATER</span>
              <span className="text-accent-breeze font-normal">{hub.primary_hub}</span>
            </div>
            <div className="text-2xl font-normal text-ink italic tracking-tighter uppercase">{hub.primary_hub} NODE</div>
            <div className="mt-4 h-1 w-full bg-white/5 overflow-hidden">
              <div 
                className="h-full bg-accent-breeze transition-all duration-500"
                style={{ width: `${hub.throughput_index * 100}%` }}
              />
            </div>
            <div className="mt-2 text-[11px] text-accent-breeze uppercase font-normal">Throughput: {Math.round(hub.throughput_index * 100)}%</div>
          </div>
        ))}
      </div>

      {activeRegion ? (
        <div className="p-6 border border-hairline/20 bg-canvas min-h-[300px] relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 text-[100px] font-normal text-ink/5 pointer-events-none select-none italic leading-none">{activeRegion.region.toUpperCase()}</div>
          
          <h3 className="text-xl font-normal text-ink uppercase italic tracking-tighter mb-8 border-b border-hairline pb-4">
            Supply Chain Topology: {activeRegion.region}
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 relative z-10">
            {/* Visualizer (Abstract Lines) */}
            <div className="relative h-48 border border-hairline bg-canvas-soft/40 p-4">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="w-16 h-16 border-2 border-hairline flex items-center justify-center font-normal text-ink bg-accent-breeze/10 animate-pulse">
                  {activeRegion.primary_hub}
                </div>
              </div>
              
              {activeRegion.routes.map((route, i) => {
                const angle = (360 / activeRegion.routes.length) * i;
                const distance = 80;
                const x = Math.cos(angle * Math.PI / 180) * distance;
                const y = Math.sin(angle * Math.PI / 180) * distance;
                
                return (
                  <div key={i} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    <div 
                      className="h-px bg-white/20 origin-left transition-all duration-300"
                      style={{ transform: `rotate(${angle}deg)`, width: `${distance}px` }}
                    />
                    <div 
                      className="absolute px-2 py-1 border border-white/20 bg-canvas-card text-[11px] text-ink/60 whitespace-nowrap"
                      style={{ transform: `translate(${x}px, ${y}px)` }}
                    >
                      {route.from} ({route.latency_days}d)
                    </div>
                  </div>
                );
              })}
            </div>

            {/* List View */}
            <div className="space-y-4">
              <h4 className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm leading-none">Vulnerability Assessment</h4>
              <div className="space-y-3">
                {activeRegion.routes.map((route, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-white/5 border border-hairline group hover:border-hairline/40 transition-all">
                    <div className="space-y-1">
                      <div className="text-xs font-normal text-ink uppercase leading-none">{route.from} ➔ {activeRegion.primary_hub}</div>
                      <div className="text-[11px] text-body-mid uppercase leading-none">Mode: {route.mode} // Latency: {route.latency_days} Days</div>
                    </div>
                    <div className={`text-[11px] font-normal ${route.latency_days > 12 ? 'text-accent-sunset' : 'text-accent-breeze'}`}>
                      {route.latency_days > 12 ? 'EXTENDED' : 'OPTIMAL'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-48 flex items-center justify-center border border-hairline bg-canvas-card text-ink/20 uppercase text-xs tracking-caption-mono-sm">
          Select Supply Chain Theater for Link Visualization
        </div>
      )}
    </div>
  );
};

export default SupplyChainGraph;
