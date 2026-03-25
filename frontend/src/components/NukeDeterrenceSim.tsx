'use client';

import React from 'react';

export interface NuclearArsenal {
  country: string;
  total_warheads: number;
  deployed: number;
  triad: {
    land: { icbms?: number; missiles?: number; status?: string; platforms: string[] };
    sea: { slbms?: number | string; submarines?: number; platforms: string[] };
    air: { bombers?: number; platforms: string[]; status?: string };
  };
  doctrine: string;
  delivery_systems_modernization: number;
}

interface NukeDeterrenceSimProps {
  arsenals?: NuclearArsenal[];
}

const NukeDeterrenceSim: React.FC<NukeDeterrenceSimProps> = ({ arsenals = [] }) => {
  // Use first two from API or fallback to sample
  const displayForces = arsenals.length >= 2 
    ? arsenals.slice(0, 2).map(a => ({
        actor: a.country === 'RUS' ? 'RED_FORCE' : a.country === 'USA' ? 'BLUE_FORCE' : a.country,
        warheads: a.total_warheads,
        delivery: 'Triad',
        survivability: a.delivery_systems_modernization,
        readiness: a.deployed > 0 ? 'Operational' : 'Stored',
        deployed: a.deployed
      }))
    : [
        { actor: 'RED_FORCE', warheads: 5500, delivery: 'Silo/SLBM/Air', survivability: 0.94, readiness: 'Alert', deployed: 1710 },
        { actor: 'BLUE_FORCE', warheads: 5200, delivery: 'Silo/SLBM/Air', survivability: 0.92, readiness: 'Operational', deployed: 1770 }
      ];

  return (
    <div className="space-y-8 font-mono text-sm uppercase">
      <div className="flex justify-between items-center border-b border-white/10 pb-4">
        <div>
          <h3 className="text-xl font-black text-white italic tracking-tighter tracking-widest leading-none">Nuclear Deterrence Equilibrium</h3>
          <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest font-bold">Second-Strike Capability & Mutually Assured Destruction Modeling</p>
        </div>
        <div className="text-right">
          <div className="text-[10px] text-[#ff0040] font-black animate-pulse">STATUS: HAITI-4 (ELEVATED)</div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {displayForces.map((force, i) => (
          <div key={i} className="p-6 border border-white/5 bg-[#111] space-y-6">
            <div className="flex justify-between items-start">
              <span className="text-lg font-black text-white italic tracking-tighter">{force.actor}</span>
              <span className="text-[8px] bg-white/10 px-2 py-0.5 text-white/60 font-black">{force.readiness}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1">
                <div className="text-[8px] text-white/40 font-bold uppercase">Warhead Count</div>
                <div className="text-2xl font-black text-[#ff0040] tracking-tighter italic">{force.warheads}</div>
              </div>
              <div className="space-y-1">
                <div className="text-[8px] text-white/40 font-bold uppercase">Survivability</div>
                <div className="text-2xl font-black text-[#00ff41] tracking-tighter italic">{Math.round(force.survivability * 100)}%</div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-[9px] text-white/20 font-bold tracking-widest uppercase">Triad Deployment (Est.)</div>
              <div className="flex gap-1 h-2">
                <div className="bg-[#ff0040] flex-[4] rounded-sm" title="Silo" />
                <div className="bg-[#00e5ff] flex-[3] rounded-sm" title="SLBM" />
                <div className="bg-[#ffbf00] flex-[3] rounded-sm" title="Air" />
              </div>
              <div className="flex justify-between text-[8px] text-white/30 uppercase font-black">
                <span>Land_Silo</span>
                <span>Sea_Sub</span>
                <span>Air_Bomb</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 border border-[#ff0040]/30 bg-[#ff0040]/5">
        <h4 className="text-xs font-black text-[#ff0040] mb-4 uppercase tracking-widest leading-none">Deterrence Logic: Launch On Warning (LOW)</h4>
        <div className="flex items-center gap-8">
          <div className="flex-1 space-y-4">
            <p className="text-[10px] text-[#ff0040]/70 leading-relaxed italic normal-case">
              Simulated flight times for ICBMs crossing the pole: 28-32 Minutes. Decision window for National Command Authority: less than 12 Minutes. Probability of Escalation Cascade: 0.84 under current signal density.
            </p>
          </div>
          <div className="w-32 aspect-square border border-[#ff0040]/40 flex items-center justify-center relative">
            <div className="absolute inset-2 border border-[#ff0040]/20 animate-spin-slow rotate-45" />
            <span className="text-[#ff0040] text-[8px] font-black uppercase text-center">MAD_CHECK<br/>FAILABLE</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NukeDeterrenceSim;
