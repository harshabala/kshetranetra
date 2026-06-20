'use client';

import React from 'react';
import GlobalStabilityIndex from './GlobalStabilityIndex';
import { ForceCompositionChart } from './ForceCompositionChart';
import IntelligenceTicker from './IntelligenceTicker';

const DashboardOverview: React.FC = () => {
  return (
    <div className="space-y-6 font-mono uppercase">
      <IntelligenceTicker />
      
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <section className="p-6 border border-white/10 bg-[#111]">
            <div className="flex justify-between items-end mb-6">
              <h2 className="text-2xl font-black text-white italic tracking-tighter leading-none">Theater Overview</h2>
              <div className="text-[10px] text-white/30 font-bold uppercase tracking-widest leading-none">DEFCON LEVEL: 3</div>
            </div>
            <div className="aspect-video bg-black/40 border border-white/5 flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-20 pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
              <div className="text-[10px] text-[#00ff41] font-bold animate-pulse">WAR_ROOM_MAP_FEED_OFFLINE // SIMULATING DATA</div>
              {/* Abstract lines to simulate a map */}
              <svg className="absolute inset-0 w-full h-full opacity-10" viewBox="0 0 100 100">
                <path d="M0,50 Q25,25 50,50 T100,50" fill="none" stroke="#00ff41" strokeWidth="0.5" />
                <path d="M20,0 L80,100" fill="none" stroke="#00ff41" strokeWidth="0.2" />
                <circle cx="45" cy="30" r="1.5" fill="#ff0040" />
                <circle cx="70" cy="60" r="1" fill="#ffbf00" />
              </svg>
            </div>
          </section>

          <GlobalStabilityIndex />
        </div>

        <div className="space-y-6">
          <section className="p-6 border border-white/10 bg-[#111] h-full">
            <h2 className="text-xl font-black text-white italic tracking-tighter leading-none mb-6 uppercase">Force Readiness</h2>
            <div className="space-y-8">
              <ForceCompositionChart 
                forces={[
                  { country_code: 'USA', army: 480000, navy: 340000, air_force: 320000, special_forces: 50000, reserves: 800000 },
                  { country_code: 'CHN', army: 970000, navy: 240000, air_force: 390000, special_forces: 30000, reserves: 510000 },
                  { country_code: 'RUS', army: 550000, navy: 150000, air_force: 160000, special_forces: 20000, reserves: 2000000 }
                ]}
              />
              
              <div className="pt-6 border-t border-white/5 space-y-4">
                <div className="text-[10px] font-bold text-white/30 tracking-widest uppercase leading-none">Operational Status</div>
                <div className="space-y-2">
                  {[
                    { label: 'Satellite Coverage', val: '98%', status: 'green' },
                    { label: 'Nuclear Triad', val: 'STANDBY', status: 'amber' },
                    { label: 'Cyber Defense', val: 'ATTACK_LOCKED', status: 'red' }
                  ].map((s, i) => (
                    <div key={i} className="flex justify-between items-center text-[11px]">
                      <span className="text-white/60">{s.label}</span>
                      <span className={`font-bold ${
                        s.status === 'green' ? 'text-[#00ff41]' :
                        s.status === 'amber' ? 'text-[#ffbf00]' : 'text-[#ff0040]'
                      }`}>{s.val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;
