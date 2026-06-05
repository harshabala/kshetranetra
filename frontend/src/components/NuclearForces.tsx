'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';

interface NuclearArsenal {
  country: string;
  total_warheads: number;
  deployed: number;
  reserve: number;
  retired_awaiting_dismantlement: number;
  delivery_systems: { icbm: number; slbm: number; bomber: number };
  first_test_year: number;
  policy: string;
  npt_status: string;
}

interface NuclearForcesProps { arsenals: NuclearArsenal[]; }

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', RUS: '🇷🇺', CHN: '🇨🇳', FRA: '🇫🇷', GBR: '🇬🇧', IND: '🇮🇳', PAK: '🇵🇰', ISR: '🇮🇱', PRK: '🇰🇵',
};

export default function NuclearForces({ arsenals }: NuclearForcesProps) {
  const [selectedCountry, setSelectedCountry] = useState<NuclearArsenal | null>(null);
  const totalWarheads = useMemo(() => arsenals.reduce((s, a) => s + a.total_warheads, 0), [arsenals]);
  const sorted = useMemo(() => [...arsenals].sort((a, b) => b.total_warheads - a.total_warheads), [arsenals]);
  const maxWarheads = sorted[0]?.total_warheads || 1;

  return (
    <div className="hud-panel p-6 md:p-8 border border-[#ffbf00]/20">
      <div className="text-center mb-8">
        <div className="hud-kicker text-[#ffbf00]">TOTAL GLOBAL NUCLEAR WARHEADS — AUTHORITATIVE SEED</div>
        <div className="text-[#ff0040] text-5xl font-black tracking-[-2.5px] mt-1 tabular-nums">☢ {totalWarheads.toLocaleString()}</div>
      </div>

      {/* Modernized bar chart — HUD Tailwind, interactive */}
      <div className="mb-10">
        <div className="text-[10px] text-white/40 tracking-[2px] mb-3 pl-14">ARSENAL SIZE (SORTED) — CLICK FOR DETAIL + SIM HOOK</div>
        {sorted.map((a) => {
          const barPct = Math.max((a.total_warheads / maxWarheads) * 100, 2);
          const deployedPct = (a.deployed / maxWarheads) * 100;
          const isSelected = selectedCountry?.country === a.country;
          return (
            <div 
              key={a.country} 
              onClick={() => setSelectedCountry(isSelected ? null : a)} 
              className={`flex items-center mb-2.5 group cursor-pointer rounded transition ${isSelected ? 'bg-white/5' : 'hover:bg-white/[0.015]'}`}
            >
              <div className="w-14 text-right pr-3 flex items-center justify-end gap-1.5 text-sm shrink-0">
                <span>{FLAG_EMOJIS[a.country]}</span>
                <span className="text-white/50 text-xs font-bold">{a.country}</span>
              </div>
              <div className="flex-1 relative h-5 bg-black/60 border border-white/10 rounded overflow-hidden">
                <div className="absolute inset-y-0 left-0 bg-[#ff0040]/30 transition-all duration-500" style={{ width: `${barPct}%` }} />
                <div className="absolute inset-y-0 left-0 bg-[#ff0040] transition-all duration-500" style={{ width: `${deployedPct}%` }} />
                <div className="absolute right-2 top-0.5 text-[10px] font-black text-[#ff8800] tabular-nums tracking-tight">{a.total_warheads.toLocaleString()}</div>
              </div>
              <div className="w-9 text-[9px] text-right text-white/30 pl-2 font-mono">{a.deployed}</div>
            </div>
          );
        })}
        <div className="flex gap-5 text-[10px] text-white/40 pl-14 mt-2">
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-1.5 bg-[#ff0040]" /> Deployed</div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-1.5 bg-[#ff0040]/30" /> Total inventory</div>
        </div>
      </div>

      {/* Triad cards — elevated grid using hud-panel */}
      <div className="hud-kicker text-[#ffbf00] mb-3 tracking-[1.5px]">NUCLEAR TRIAD DELIVERY SYSTEMS (ACTIVE INVENTORY)</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8">
        {sorted.filter((a) => (a.delivery_systems.icbm + a.delivery_systems.slbm + a.delivery_systems.bomber) > 0).map((a) => {
          const total = a.delivery_systems.icbm + a.delivery_systems.slbm + a.delivery_systems.bomber || 1;
          const icbmPct = (a.delivery_systems.icbm / total) * 100;
          const slbmPct = (a.delivery_systems.slbm / total) * 100;
          const bomberPct = 100 - icbmPct - slbmPct;
          return (
            <div key={a.country} className="hud-panel p-4 border border-white/10 text-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{FLAG_EMOJIS[a.country]}</span>
                <span className="font-bold text-white/90">{a.country}</span>
                <span className="ml-auto text-[9px] text-white/40">{total} DELIVERY</span>
              </div>
              <div className="h-2.5 flex rounded overflow-hidden border border-white/10 mb-2 bg-black/40">
                <div style={{ width: `${icbmPct}%` }} className="bg-[#ff0040]" title="ICBM" />
                <div style={{ width: `${slbmPct}%` }} className="bg-[#0088ff]" title="SLBM" />
                <div style={{ width: `${bomberPct}%` }} className="bg-[#ffbf00]" title="Bomber" />
              </div>
              <div className="flex justify-between text-[10px] text-white/50 font-mono">
                <span>ICBM {a.delivery_systems.icbm}</span>
                <span>SLBM {a.delivery_systems.slbm}</span>
                <span>B {a.delivery_systems.bomber}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Detail */}
      {selectedCountry && (
        <div style={{ background: '#111', border: '1px solid #ffbf0033', borderRadius: 8, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: '#e0e0e0', fontSize: 18 }}>{FLAG_EMOJIS[selectedCountry.country]} {selectedCountry.country}</span>
            <button onClick={() => setSelectedCountry(null)} style={{ background: 'transparent', border: 'none', color: '#555', fontSize: 16, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {[
              { l: 'TOTAL', v: selectedCountry.total_warheads.toLocaleString(), c: '#ff0040' },
              { l: 'DEPLOYED', v: selectedCountry.deployed.toLocaleString(), c: '#ff8800' },
              { l: 'RESERVE', v: selectedCountry.reserve.toLocaleString(), c: '#ffbf00' },
              { l: 'FIRST TEST', v: String(selectedCountry.first_test_year), c: '#00e5ff' },
              { l: 'POLICY', v: selectedCountry.policy, c: '#00ff41' },
              { l: 'NPT STATUS', v: selectedCountry.npt_status, c: '#aa66ff' },
            ].map((s) => (
              <div key={s.l}><div style={{ color: '#555', fontSize: 9, letterSpacing: 1 }}>{s.l}</div><div style={{ color: s.c, fontSize: 12, marginTop: 2 }}>{s.v}</div></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
