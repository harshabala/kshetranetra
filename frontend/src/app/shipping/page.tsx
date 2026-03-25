'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import MaritimeTradeCorridors from '@/components/MaritimeTradeCorridors';

export default function ShippingPage() {
  return (
    <PageWrapper title="MARITIME SHIPPING" subtitle="GLOBAL LOGISTICS & CHOKEPOINT SURVEILLANCE">
      <div className="max-w-7xl mx-auto space-y-8 pb-20 text-[#00e5ff]">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-8">
            <MaritimeTradeCorridors />
            
            <section className="p-6 border border-white/10 bg-black/40">
              <h3 className="text-xs font-bold text-white uppercase tracking-widest leading-none mb-6">Strategic Re-Routing Patterns</h3>
              <div className="space-y-4">
                {[
                  { route: 'Cape of Good Hope Bypass', utilization: '+440%', impact: 'High Cost' },
                  { route: 'Northern Sea Route (NSR)', utilization: '+12%', impact: 'Seasonal' },
                  { route: 'Trans-Siberian Rail Overload', utilization: 'ELEVATED', impact: 'Medium Latency' }
                ].map((r, i) => (
                  <div key={i} className="flex justify-between items-center text-[11px] border-b border-white/5 pb-3">
                    <span className="text-white/60 font-bold uppercase font-mono">{r.route}</span>
                    <div className="flex gap-8">
                      <span className="text-[#ffbf00] font-black font-mono">{r.utilization}</span>
                      <span className="text-white/30 uppercase font-black font-mono text-[9px]">{r.impact}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="space-y-6 border-l border-white/5 pl-6">
            <section className="p-6 border border-[#ff0040]/30 bg-[#ff0040]/5">
              <h4 className="text-[10px] font-black text-[#ff0040] mb-4 uppercase tracking-widest leading-none">// INSURANCE ALERT</h4>
              <p className="text-[11px] text-[#ff0040]/70 leading-relaxed italic normal-case font-mono">
                War-risk premiums for Red Sea transit have exceeded vessel lease costs. All major container fleets (Maersk, Hapag-Lloyd) are officially maintaining "Avoidance Protocol Delta."
              </p>
            </section>

            <section className="p-6 border border-white/10 bg-black/40 space-y-6">
              <h4 className="text-[10px] font-black text-white/40 uppercase tracking-widest leading-none">Hub Saturation</h4>
              <div className="space-y-4">
                {[
                  { name: 'Singapore', val: 94 },
                  { name: 'Rotterdam', val: 82 },
                  { name: 'Los Angeles', val: 71 }
                ].map((h) => (
                  <div key={h.name} className="space-y-2">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-white/60">{h.name}</span>
                      <span className="text-white font-black">{h.val}%</span>
                    </div>
                    <div className="h-1 bg-white/5 overflow-hidden">
                      <div className="h-full bg-[#00ff41] transition-all duration-1000" style={{ width: `${h.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
