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
            onClick={() => setActiveRegion(hub)}
            className={`p-4 border cursor-pointer transition-all ${
              activeRegion?.region === hub.region ? 'border-[#00e5ff] bg-[#00e5ff]/10' : 'border-white/5 bg-[#111] hover:border-white/20'
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <span className="text-[10px] text-white/30 uppercase tracking-widest leading-none font-bold">{hub.region} THEATER</span>
              <span className="text-[#00e5ff] font-bold">{hub.primary_hub}</span>
            </div>
            <div className="text-2xl font-black text-white italic tracking-tighter uppercase">{hub.primary_hub} NODE</div>
            <div className="mt-4 h-1 w-full bg-white/5 overflow-hidden">
              <div 
                className="h-full bg-[#00e5ff] transition-all duration-1000"
                style={{ width: `${hub.throughput_index * 100}%` }}
              />
            </div>
            <div className="mt-2 text-[9px] text-[#00e5ff] uppercase font-bold">Throughput: {Math.round(hub.throughput_index * 100)}%</div>
          </div>
        ))}
      </div>

      {activeRegion ? (
        <div className="p-6 border border-[#00e5ff]/20 bg-[#0d0f15] min-h-[300px] relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 text-[100px] font-black text-white/5 pointer-events-none select-none italic leading-none">{activeRegion.region.toUpperCase()}</div>
          
          <h3 className="text-xl font-black text-white uppercase italic tracking-tighter mb-8 border-b border-white/5 pb-4">
            Supply Chain Topology: {activeRegion.region}
          </h3>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 relative z-10">
            {/* Visualizer (Abstract Lines) */}
            <div className="relative h-48 border border-white/5 bg-black/40 p-4">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                <div className="w-16 h-16 border-2 border-[#00e5ff] flex items-center justify-center font-bold text-white bg-[#00e5ff]/10 animate-pulse">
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
                      className="h-px bg-white/20 origin-left transition-all duration-700"
                      style={{ transform: `rotate(${angle}deg)`, width: `${distance}px` }}
                    />
                    <div 
                      className="absolute px-2 py-1 border border-white/20 bg-[#111] text-[8px] text-white/60 whitespace-nowrap"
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
              <h4 className="text-[10px] text-white/30 uppercase font-bold tracking-widest leading-none">Vulnerability Assessment</h4>
              <div className="space-y-3">
                {activeRegion.routes.map((route, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-white/5 border border-white/10 group hover:border-[#00e5ff]/40 transition-all">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-white uppercase leading-none">{route.from} ➔ {activeRegion.primary_hub}</div>
                      <div className="text-[9px] text-white/40 uppercase leading-none">Mode: {route.mode} // Latency: {route.latency_days} Days</div>
                    </div>
                    <div className={`text-[10px] font-bold ${route.latency_days > 12 ? 'text-[#ffbf00]' : 'text-[#00ff41]'}`}>
                      {route.latency_days > 12 ? 'EXTENDED' : 'OPTIMAL'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-48 flex items-center justify-center border border-white/5 bg-[#111] text-white/20 uppercase text-xs tracking-[0.2em]">
          Select Supply Chain Theater for Link Visualization
        </div>
      )}
    </div>
  );
};

export default SupplyChainGraph;
