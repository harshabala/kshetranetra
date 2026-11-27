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
          <div className="p-3 bg-canvas border border-hairline/20">
            <div className="text-[11px] text-accent-breeze uppercase tracking-caption-mono-sm">Global Maritime Traffic</div>
            <div className="text-xl font-normal text-ink">{totalVessels.toLocaleString()} <span className="text-[11px] font-normal text-body-mid">VESSELS / YEAR</span></div>
          </div>
          
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {lanes.map(lane => (
              <div 
                key={lane.id}
                role="button"
                tabIndex={0}
                aria-label={`Inspect shipping lane ${lane.name}`}
                onClick={() => setSelectedLane(lane)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedLane(lane);
                  }
                }}
                className={`p-3 border transition-all cursor-pointer relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${ selectedLane?.id === lane.id ? 'border-hairline bg-accent-breeze/10' : 'border-hairline bg-canvas-card hover:border-hairline/30' }`}
              >
                <div className="flex justify-between items-start">
                  <span className="font-normal text-ink uppercase group-hover:text-accent-breeze transition-colors">{lane.name}</span>
                  {lane.choke_point && (
                    <span className="text-[11px] bg-hostile text-ink px-1 font-normal">CHOKE POINT</span>
                  )}
                </div>
                <div className="flex justify-between text-[11px] mt-2">
                  <span className="text-body-mid uppercase">Security</span>
                  <span className={`font-normal ${ lane.security_level === 'critical' ? 'text-hostile' : lane.security_level === 'high' ? 'text-accent-sunset' : 'text-accent-breeze' }`}>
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
            <div className="border border-hairline/30 bg-canvas p-6 space-y-6 h-full /5">
              <header className="flex justify-between items-start border-b border-hairline/20 pb-4">
                <div>
                  <h2 className="text-3xl font-normal text-ink uppercase tracking-tighter italic">{selectedLane.name}</h2>
                  <div className="text-xs text-accent-breeze font-normal mt-1">THEATER STATUS: {selectedLane.security_level.toUpperCase()} VULNERABILITY</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-body-mid uppercase">Annual Transit</div>
                  <div className="text-2xl font-normal text-accent-breeze">{selectedLane.vessels_per_year.toLocaleString()}</div>
                </div>
              </header>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <section>
                    <h4 className="text-[11px] text-accent-breeze uppercase font-normal mb-2">Strategic Assessment</h4>
                    <p className="text-xs text-ink/70 leading-relaxed italic">{selectedLane.strategic_importance}</p>
                  </section>
                  <section>
                    <h4 className="text-[11px] text-accent-breeze uppercase font-normal mb-2">Controlled By / Littoral States</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedLane.controlled_by.map(c => (
                        <span key={c} className="px-2 py-0.5 border border-white/20 text-[11px] text-ink font-normal">{c}</span>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section>
                    <h4 className="text-[11px] text-hostile uppercase font-normal mb-2">Kinetic & Hybrid Threats</h4>
                    <div className="space-y-1">
                      {selectedLane.primary_threats.map(t => (
                        <div key={t} className="flex items-center gap-2 text-xs text-hostile">
                          <span className="animate-pulse">▶</span> {t}
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h4 className="text-[11px] text-accent-breeze uppercase font-normal mb-2">Primary Cargo Composition</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedLane.cargo_types.map(c => (
                        <span key={c} className="px-2 py-1 bg-white/5 text-[11px] text-ink/60">{c}</span>
                      ))}
                    </div>
                  </section>
                </div>
              </div>

              <div className="pt-6 border-t border-hairline">
                <div className="text-[11px] text-body-mid uppercase mb-3">Navigation Coordinates (Sample Nodes)</div>
                <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
                  {selectedLane.coordinates.map((coord, i) => (
                    <div key={i} className="px-3 py-1 bg-canvas-card border border-hairline text-[11px] text-body-mid shrink-0">
                      [{coord[0].toFixed(2)}, {coord[1].toFixed(2)}]
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center border border-hairline/10 bg-canvas text-center p-12 space-y-4">
              <div className="w-16 h-16 border-2 border-hairline/20 rounded-full flex items-center justify-center animate-spin-slow">
                <div className="w-8 h-1 bg-accent-breeze/40" />
              </div>
              <div className="text-ink/20 uppercase text-xs tracking-caption-mono-sm">Select maritime artery for detailed intelligence briefing</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShippingLanesMap;
