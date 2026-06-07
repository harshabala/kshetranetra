'use client';

import React, { useState } from 'react';

interface ShippingLane {
  id: string;
  name: string;
  coordinates: number[][];
  vessels_per_year: number;
  cargo_types: string[];
  strategic_importance: string;
  choke_point: boolean;
  security_level: 'low' | 'medium' | 'high' | 'critical';
  primary_threats: string[];
  controlled_by: string[];
}

interface Props {
  lanes: ShippingLane[];
}

const ShippingLanesMap: React.FC<Props> = ({ lanes }) => {
  const [selectedLane, setSelectedLane] = useState<ShippingLane | null>(null);

  const totalVessels = lanes.reduce((sum, l) => sum + l.vessels_per_year, 0);

  return (
    <div className="space-y-6 font-mono text-sm">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Interactive List */}
        <div className="lg:col-span-1 space-y-3">
          <div className="p-3 bg-[#0d0f15] border border-[#00e5ff]/20">
            <div className="text-[10px] text-[#00e5ff] uppercase tracking-widest">Global Maritime Traffic</div>
            <div className="text-xl font-bold text-white">{totalVessels.toLocaleString()} <span className="text-[10px] font-normal text-white/40">VESSELS / YEAR</span></div>
          </div>
          
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {lanes.map(lane => (
              <div 
                key={lane.id}
                onClick={() => setSelectedLane(lane)}
                className={`p-3 border transition-all cursor-pointer relative group ${
                  selectedLane?.id === lane.id ? 'border-[#00e5ff] bg-[#00e5ff]/10' : 'border-white/10 bg-[#111] hover:border-[#00e5ff]/30'
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="font-bold text-white uppercase group-hover:text-[#00e5ff] transition-colors">{lane.name}</span>
                  {lane.choke_point && (
                    <span className="text-[8px] bg-[#ff0040] text-white px-1 font-bold">CHOKE POINT</span>
                  )}
                </div>
                <div className="flex justify-between text-[10px] mt-2">
                  <span className="text-white/40 uppercase">Security</span>
                  <span className={`font-bold ${
                    lane.security_level === 'critical' ? 'text-[#ff0040]' :
                    lane.security_level === 'high' ? 'text-[#ffbf00]' : 'text-[#00ff41]'
                  }`}>
                    {lane.security_level.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Visualization & Intelligence */}
        <div className="lg:col-span-2">
          {selectedLane ? (
            <div className="border border-[#00e5ff]/30 bg-[#0d0f15] p-6 space-y-6 h-full shadow-2xl shadow-[#00e5ff]/5">
              <header className="flex justify-between items-start border-b border-[#00e5ff]/20 pb-4">
                <div>
                  <h2 className="text-3xl font-black text-white uppercase tracking-tighter italic">{selectedLane.name}</h2>
                  <div className="text-xs text-[#00e5ff] font-bold mt-1">THEATER STATUS: {selectedLane.security_level.toUpperCase()} VULNERABILITY</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-white/40 uppercase">Annual Transit</div>
                  <div className="text-2xl font-bold text-[#00ff41]">{selectedLane.vessels_per_year.toLocaleString()}</div>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <section>
                    <h4 className="text-[10px] text-[#00e5ff] uppercase font-bold mb-2">Strategic Assessment</h4>
                    <p className="text-xs text-white/70 leading-relaxed italic">{selectedLane.strategic_importance}</p>
                  </section>
                  <section>
                    <h4 className="text-[10px] text-[#00e5ff] uppercase font-bold mb-2">Controlled By / Littoral States</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedLane.controlled_by.map(c => (
                        <span key={c} className="px-2 py-0.5 border border-white/20 text-[10px] text-white font-bold">{c}</span>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section>
                    <h4 className="text-[10px] text-[#ff0040] uppercase font-bold mb-2">Kinetic & Hybrid Threats</h4>
                    <div className="space-y-1">
                      {selectedLane.primary_threats.map(t => (
                        <div key={t} className="flex items-center gap-2 text-xs text-[#ff0040]">
                          <span className="animate-pulse">▶</span> {t}
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[10px] text-[#00e5ff] uppercase font-bold mb-2">Primary Cargo Composition</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedLane.cargo_types.map(c => (
                        <span key={c} className="px-2 py-1 bg-white/5 text-[10px] text-white/60">{c}</span>
                      ))}
                    </div>
                  </section>
                </div>
              </div>

              <div className="pt-6 border-t border-white/5">
                <div className="text-[10px] text-white/30 uppercase mb-3">Navigation Coordinates (Sample Nodes)</div>
                <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                  {selectedLane.coordinates.map((coord, i) => (
                    <div key={i} className="px-3 py-1 bg-[#111] border border-white/10 text-[10px] text-white/50 shrink-0">
                      [{coord[0].toFixed(2)}, {coord[1].toFixed(2)}]
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-[#00e5ff]/10 bg-[#0d0f15] text-center p-12 space-y-4">
              <div className="w-16 h-16 border-2 border-[#00e5ff]/20 rounded-full flex items-center justify-center animate-spin-slow">
                <div className="w-8 h-1 bg-[#00e5ff]/40" />
              </div>
              <div className="text-white/20 uppercase text-xs tracking-[0.2em]">Select maritime artery for detailed intelligence briefing</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShippingLanesMap;
