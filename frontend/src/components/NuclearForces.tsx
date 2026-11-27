'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { PanelCloseButton } from '@/components/ui';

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
    <div className="hud-panel p-6 md:p-8 border border-hairline/20">
      <div className="text-center mb-8">
        <div className="hud-kicker text-accent-sunset">TOTAL GLOBAL NUCLEAR WARHEADS — AUTHORITATIVE SEED</div>
        <div className="text-hostile text-5xl font-normal tracking-[-2.5px] mt-1 tabular-nums">☢ {totalWarheads.toLocaleString()}</div>
      </div>

      {/* Modernized bar chart — HUD Tailwind, interactive */}
      <div className="mb-10">
        <div className="text-[11px] text-body-mid tracking-[2px] mb-3 pl-14">ARSENAL SIZE (SORTED) — CLICK FOR DETAIL + SIM HOOK</div>
        {sorted.map((a) => {
          const barPct = Math.max((a.total_warheads / maxWarheads) * 100, 2);
          const deployedPct = (a.deployed / maxWarheads) * 100;
          const isSelected = selectedCountry?.country === a.country;
          return (
            <div 
              key={a.country} 
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${a.country} nuclear arsenal`}
              onClick={() => setSelectedCountry(isSelected ? null : a)} 
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCountry(isSelected ? null : a);
                }
              }}
              className={`flex items-center mb-2.5 group cursor-pointer rounded transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${isSelected ? 'bg-white/5' : 'hover:bg-white/[0.015]'}`}
            >
              <div className="w-14 text-right pr-3 flex items-center justify-end gap-1.5 text-sm shrink-0">
                <span>{FLAG_EMOJIS[a.country]}</span>
                <span className="text-body-mid text-xs font-normal">{a.country}</span>
              </div>
              <div className="flex-1 relative h-5 bg-canvas-soft/60 border border-hairline rounded overflow-hidden">
                <div className="absolute inset-y-0 left-0 bg-hostile/30 transition-all duration-500" style={{ width: `${barPct}%` }} />
                <div className="absolute inset-y-0 left-0 bg-hostile transition-all duration-500" style={{ width: `${deployedPct}%` }} />
                <div className="absolute right-2 top-0.5 text-[11px] font-normal text-accent-sunset tabular-nums tracking-tight">{a.total_warheads.toLocaleString()}</div>
              </div>
              <div className="w-9 text-[11px] text-right text-body-mid pl-2 font-mono">{a.deployed}</div>
            </div>
          );
        })}
        <div className="flex gap-5 text-[11px] text-body-mid pl-14 mt-2">
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-1.5 bg-hostile" /> Deployed</div>
          <div className="flex items-center gap-1.5"><span className="inline-block w-3 h-1.5 bg-hostile/30" /> Total inventory</div>
        </div>
      </div>

      {/* Triad cards — elevated grid using hud-panel */}
      <div className="hud-kicker text-accent-sunset mb-3 tracking-[1.5px]">NUCLEAR TRIAD DELIVERY SYSTEMS (ACTIVE INVENTORY)</div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-8">
        {sorted.filter((a) => (a.delivery_systems.icbm + a.delivery_systems.slbm + a.delivery_systems.bomber) > 0).map((a) => {
          const total = a.delivery_systems.icbm + a.delivery_systems.slbm + a.delivery_systems.bomber || 1;
          const icbmPct = (a.delivery_systems.icbm / total) * 100;
          const slbmPct = (a.delivery_systems.slbm / total) * 100;
          const bomberPct = 100 - icbmPct - slbmPct;
          return (
            <div key={a.country} className="hud-panel p-4 border border-hairline text-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{FLAG_EMOJIS[a.country]}</span>
                <span className="font-normal text-ink/90">{a.country}</span>
                <span className="ml-auto text-[11px] text-body-mid">{total} DELIVERY</span>
              </div>
              <div className="h-2.5 flex rounded overflow-hidden border border-hairline mb-2 bg-canvas-soft/40">
                <div style={{ width: `${icbmPct}%` }} className="bg-hostile" title="ICBM" />
                <div style={{ width: `${slbmPct}%` }} className="bg-accent-breeze" title="SLBM" />
                <div style={{ width: `${bomberPct}%` }} className="bg-accent-sunset" title="Bomber" />
              </div>
              <div className="flex justify-between text-[11px] text-body-mid font-mono">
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
        <div style={{ background: '#191919', border: '1px solid #ffbf0033', borderRadius: 8, padding: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ color: '#dadbdf', fontSize: 18 }}>{FLAG_EMOJIS[selectedCountry.country]} {selectedCountry.country}</span>
            <PanelCloseButton onClick={() => setSelectedCountry(null)} label="Close nuclear forces detail" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
            {[
              { l: 'TOTAL', v: selectedCountry.total_warheads.toLocaleString(), c: '#ff0040' },
              { l: 'DEPLOYED', v: selectedCountry.deployed.toLocaleString(), c: '#ff7a17' },
              { l: 'RESERVE', v: selectedCountry.reserve.toLocaleString(), c: '#ffbf00' },
              { l: 'FIRST TEST', v: String(selectedCountry.first_test_year), c: '#00e5ff' },
              { l: 'POLICY', v: selectedCountry.policy, c: '#00ff41' },
              { l: 'NPT STATUS', v: selectedCountry.npt_status, c: '#aa66ff' },
            ].map((s) => (
              <div key={s.l}><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>{s.l}</div><div style={{ color: s.c, fontSize: 12, marginTop: 2 }}>{s.v}</div></div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
