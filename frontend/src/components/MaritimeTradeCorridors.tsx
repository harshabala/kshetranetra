'use client';

import React from 'react';

interface ShippingLane {
  id: string;
  name: string;
  vessels_per_year: number;
  cargo_types: string[];
  strategic_importance: string;
  choke_point: boolean;
  security_level: 'low' | 'medium' | 'high' | 'critical';
  primary_threats: string[];
  controlled_by: string[];
}

interface MaritimeTradeCorridorsProps {
  lanes?: ShippingLane[];
}

const DEFAULT_CORRIDORS = [
  { name: 'Strait of Malacca', risk: 0.82, status: 'Congested', traffic: 'High' },
  { name: 'Suez Canal', risk: 0.94, status: 'Volatile', traffic: 'Medium' },
  { name: 'Strait of Hormuz', risk: 0.88, status: 'Militarized', traffic: 'High' },
  { name: 'Panama Canal', risk: 0.45, status: 'Restricted', traffic: 'Low' },
  { name: 'Bosphorus', risk: 0.62, status: 'Screened', traffic: 'Medium' }
];

const MaritimeTradeCorridors: React.FC<MaritimeTradeCorridorsProps> = ({ lanes }) => {
  const displayCorridors = lanes && lanes.length > 0 
    ? lanes.map(l => ({
        name: l.name,
        risk: l.security_level === 'critical' ? 0.95 : l.security_level === 'high' ? 0.85 : l.security_level === 'medium' ? 0.6 : 0.3,
        status: l.choke_point ? 'Chokepoint' : 'Open Lane',
        traffic: l.vessels_per_year > 50000 ? 'High' : l.vessels_per_year > 20000 ? 'Medium' : 'Low'
      }))
    : DEFAULT_CORRIDORS;

  return (
    <div className="font-mono text-sm uppercase space-y-6">
      <div className="flex justify-between items-end border-b border-white/10 pb-4">
        <div>
          <h3 className="text-xl font-black text-white italic tracking-tighter leading-none tracking-widest">Maritime Trade Corridors</h3>
          <p className="text-[10px] text-white/30 mt-1 uppercase tracking-widest font-bold">Global Chokepoint & Logistics Saturation Monitor</p>
        </div>
        <div className="text-right">
          <div className="text-[9px] text-[#00e5ff] font-black animate-pulse uppercase">AIS_FEED: ACTIVE</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {displayCorridors.map((c, i) => (
          <div key={i} className={`p-4 border bg-[#111] space-y-4 hover:border-[#00e5ff]/30 transition-all ${
            c.risk > 0.8 ? 'border-[#ff0040]/30' : 'border-white/5 shadow-inner'
          }`}>
            <div className="flex justify-between items-start">
              <span className="text-[9px] text-white/30 font-black leading-tight h-10">{c.name}</span>
              <div className={`text-[8px] font-black px-1 py-0.5 border ${
                c.risk > 0.8 ? 'text-[#ff0040] border-[#ff0040]/30' : 'text-[#00ff41] border-[#00ff41]/30'
              }`}>
                {c.risk > 0.8 ? 'WARN' : 'DEFN'}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[8px] text-white/20 font-bold uppercase tracking-widest leading-none">Saturation Index</div>
              <div className="flex items-center gap-2">
                <span className={`text-xl font-black italic tracking-tighter ${
                  c.risk > 0.8 ? 'text-[#ff0040]' : 'text-[#00e5ff]'
                }`}>{Math.round(c.risk * 100)}%</span>
                <div className="flex-1 h-1 bg-white/5 overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-700 ${c.risk > 0.8 ? 'bg-[#ff0040]' : 'bg-[#00e5ff]'}`}
                    style={{ width: `${c.risk * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[9px]">
              <div className="space-y-0.5">
                <div className="text-white/30 tracking-tighter font-bold">Status</div>
                <div className="text-white font-bold">{c.status}</div>
              </div>
              <div className="space-y-0.5">
                <div className="text-white/30 tracking-tighter font-bold">Traffic</div>
                <div className="text-white font-bold">{c.traffic}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border border-white/5 bg-white/5 text-[9px] text-white/40 italic leading-relaxed normal-case rounded">
        Risk metrics represent a composite of regional naval density, piracy incident probability, and geopolitical claim overlap. Strategic chokepoints exhibit higher volatility due to non-state kinetic disruptions.
      </div>
    </div>
  );
};

export default MaritimeTradeCorridors;
