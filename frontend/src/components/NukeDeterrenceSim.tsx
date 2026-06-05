'use client';

import React from 'react';
import Link from 'next/link';
import GaugeChart from '@/components/GaugeChart';
import { StatCard } from '@/components/StatCard';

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
  // Use first two from API or fallback to sample — now richer mapping using real seed triad
  const displayForces = arsenals.length >= 2 
    ? arsenals.slice(0, 2).map(a => {
        const total = a.total_warheads || 0;
        const deployed = a.deployed || 0;
        const mod = a.delivery_systems_modernization ?? 0.8;
        const land = a.triad?.land?.icbms ?? 0;
        const sea = typeof a.triad?.sea?.slbms === 'number' ? a.triad.sea.slbms : 0;
        const air = a.triad?.air?.bombers ?? 0;
        return {
          actor: a.country === 'RUS' ? 'RED_FORCE' : a.country === 'USA' ? 'BLUE_FORCE' : a.country,
          code: a.country,
          warheads: total,
          deployed,
          survivability: mod,
          readiness: deployed > 1200 ? 'ALERT' : deployed > 0 ? 'OPERATIONAL' : 'RESERVE',
          doctrine: a.doctrine || 'STANDARD',
          triadCounts: { land, sea, air },
          platforms: [
            ...(a.triad?.land?.platforms || []).slice(0,2),
            ...(a.triad?.sea?.platforms || []).slice(0,1),
            ...(a.triad?.air?.platforms || []).slice(0,1),
          ]
        };
      })
    : [
        { actor: 'RED_FORCE', code: 'RUS', warheads: 5580, deployed: 1710, survivability: 0.85, readiness: 'ALERT', doctrine: 'Escalate to De-escalate', triadCounts: {land:310, sea:160, air:60}, platforms: ['Yars/Sarmat','Borei','Tu-160'] },
        { actor: 'BLUE_FORCE', code: 'USA', warheads: 5044, deployed: 1770, survivability: 0.40, readiness: 'OPERATIONAL', doctrine: 'Calculated Ambiguity', triadCounts: {land:400, sea:240, air:66}, platforms: ['Minuteman III','Ohio-class','B-52H/B-2A'] }
      ];

  // Generate credible prefilled prompt for War Room integration (sdd-2)
  const buildSimPrompt = (f: any) => 
    `Nuclear stability scenario: Model escalation dynamics and second-strike outcomes if ${f.code} force posture shifts to ${f.deployed + 180} deployed warheads under current doctrine ("${f.doctrine}"). Include triad readiness, adversary response windows, and MAD cascade probability. Use live world state.`;

  return (
    <div className="space-y-8 font-mono text-sm">
      {/* Header — flagship HUD styling matching War Room */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-4 gap-3">
        <div>
          <div className="hud-kicker text-[#c9983a]">STRATEGIC FORCES • DETERRENCE EQUILIBRIUM</div>
          <h3 className="text-2xl font-semibold tracking-[-1.5px] text-white mt-1">Nuclear Deterrence Equilibrium</h3>
          <p className="text-[10px] text-white/50 mt-1 tracking-[1px] uppercase">SECOND-STRIKE CAPABILITY • MAD MODELING • TRIAD SURVIVABILITY</p>
        </div>
        <div className="text-right">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-[#ff0040]/40 bg-[#ff0040]/5 text-[#ff0040] text-[10px] font-black tracking-[2px]">STATUS: HAITI-4 (ELEVATED)</div>
          <div className="text-[9px] text-white/30 mt-1">SEED-DRIVEN • LIVE REFRESH</div>
        </div>
      </div>

      {/* Empty inside component */}
      {displayForces.length === 0 && (
        <div className="hud-panel p-8 text-center text-white/50">No arsenal data available for equilibrium modeling.</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {displayForces.map((force, i) => {
          const simPrompt = buildSimPrompt(force);
          const encoded = encodeURIComponent(simPrompt);
          const modPct = Math.round(force.survivability * 100);
          const deployRatio = force.deployed / Math.max(force.warheads, 1);

          return (
            <div key={i} className="hud-panel p-6 border border-white/10 space-y-5">
              {/* Actor header */}
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xl font-black text-white tracking-[-1px] italic">{force.actor}</span>
                  <div className="text-[9px] text-white/40 mt-0.5 font-bold tracking-widest">{force.code} • {force.doctrine}</div>
                </div>
                <div className={`text-[9px] font-black px-3 py-0.5 border uppercase tracking-widest ${force.readiness === 'ALERT' ? 'border-[#ff0040] text-[#ff0040]' : 'border-[#00ff41] text-[#00ff41]'}`}>
                  {force.readiness}
                </div>
              </div>

              {/* Key metrics with flagship gauges (reused GaugeChart for credibility) */}
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-1">
                <div>
                  <div className="text-[8px] text-white/40 tracking-[1.5px] font-bold mb-1">TOTAL WARHEADS</div>
                  <div className="text-4xl font-black text-[#ff0040] tracking-[-2px] tabular-nums">{force.warheads.toLocaleString()}</div>
                  <div className="text-[10px] text-white/50 mt-0.5">{force.deployed.toLocaleString()} DEPLOYED</div>
                </div>
                <div className="flex justify-end">
                  <div className="text-center">
                    <div className="text-[8px] text-white/40 tracking-[1.5px] font-bold mb-1">MODERNIZATION / SURVIVABILITY</div>
                    <GaugeChart value={modPct} max={100} label="SURVIVABILITY" size={92} color={modPct > 75 ? '#00ff41' : '#ffbf00'} />
                    <div className="text-[11px] font-black text-[#00ff41] -mt-1">{modPct}%</div>
                  </div>
                </div>
              </div>

              {/* Deployed ratio bar — real intel product feel */}
              <div>
                <div className="flex justify-between text-[9px] uppercase tracking-widest text-white/40 mb-1.5">
                  <span>DEPLOYED RATIO</span><span>{Math.round(deployRatio * 100)}%</span>
                </div>
                <div className="h-2 bg-white/5 rounded overflow-hidden border border-white/10">
                  <div className="h-full bg-gradient-to-r from-[#ff0040] to-[#ff8800]" style={{ width: `${Math.min(deployRatio * 100, 100)}%` }} />
                </div>
              </div>

              {/* Triad breakdown — upgraded from static bars, uses real seed data */}
              <div className="pt-2">
                <div className="text-[9px] text-white/30 font-bold tracking-[1.5px] mb-2">TRIAD BREAKDOWN (SEED)</div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  {[
                    { label: 'LAND', val: force.triadCounts.land, color: '#ff0040' },
                    { label: 'SEA', val: force.triadCounts.sea, color: '#00e5ff' },
                    { label: 'AIR', val: force.triadCounts.air, color: '#ffbf00' },
                  ].map((t, idx) => (
                    <div key={idx} className="hud-panel p-2.5 border border-white/5">
                      <div className="text-[10px] text-white/40">{t.label}</div>
                      <div className="text-xl font-black" style={{ color: t.color }}>{t.val}</div>
                    </div>
                  ))}
                </div>
                {force.platforms.length > 0 && (
                  <div className="text-[8px] text-white/30 mt-2 tracking-widest">KEY PLATFORMS: {force.platforms.join(' • ')}</div>
                )}
              </div>

              {/* sdd-2 Integration CTA — flagship, credible, feeds Live War Room */}
              <div className="pt-3 border-t border-white/10">
                <Link 
                  href={`/war-room?prompt=${encoded}`}
                  className="block w-full py-3 text-center rounded-xl border border-[#c9983a]/50 hover:bg-[#c9983a]/10 hover:border-[#c9983a] text-[#c9983a] text-xs font-semibold tracking-[2px] transition"
                >
                  LAUNCH WAR ROOM SIM FROM THIS POSTURE →
                </Link>
                <div className="text-[8px] text-center text-white/30 mt-1.5 tracking-widest">PRE-FILLED PROMPT • FULL ENGINE RUN • FORKABLE</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Deterrence Logic panel — elevated with better HUD treatment */}
      <div className="hud-panel p-7 border border-[#ff0040]/25 bg-[#ff0040]/[0.025]">
        <div className="flex items-center gap-3 mb-4">
          <div className="hud-kicker text-[#ff0040]">DETERRENCE LOGIC</div>
          <div className="flex-1 h-px bg-[#ff0040]/20" />
          <div className="text-[#ff0040] text-[10px] tracking-widest font-black">LAUNCH-ON-WARNING (LOW)</div>
        </div>

        <div className="grid md:grid-cols-5 gap-6 items-center">
          <div className="md:col-span-3 text-[11px] text-white/70 leading-relaxed tracking-normal normal-case">
            ICBM polar flight time: 28–32 min. NCA decision window &lt;12 min under current signal density. 
            Escalation cascade probability modeled at 0.84. Second-strike depth remains the cornerstone of strategic stability.
          </div>

          <div className="md:col-span-2 flex justify-center">
            <div className="relative w-28 h-28 border border-[#ff0040]/40 flex items-center justify-center rounded-full">
              <div className="absolute inset-3 border border-[#ff0040]/20 rounded-full animate-[spin_18s_linear_infinite]" />
              <div className="text-center">
                <div className="text-[#ff0040] text-[10px] font-black tracking-[3px]">MAD</div>
                <div className="text-[9px] text-white/60 -mt-0.5">CHECK</div>
                <div className="text-[8px] text-[#ff0040]/70 mt-1 font-mono">FAILABLE</div>
              </div>
            </div>
          </div>
        </div>

        {/* Additional integration hook */}
        <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap gap-2 text-[10px]">
          <Link href="/war-room?prompt=Run a theater simulation of accidental nuclear escalation triggered by early-warning false positive under current HAITI-4 posture." className="px-3 py-1 border border-white/20 hover:bg-white/5 rounded text-xs tracking-widest">WHAT-IF: FALSE POSITIVE ESCALATION</Link>
          <Link href="/nuclear-forces" className="px-3 py-1 border border-white/20 hover:bg-white/5 rounded text-xs tracking-widest">VIEW FULL ARSENAL MATRIX →</Link>
        </div>
      </div>
    </div>
  );
};

export default NukeDeterrenceSim;
