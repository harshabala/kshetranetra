'use client'

import React, { useState, useMemo } from 'react';
import { FilterSelect } from '@/components/ui';

interface Props {
  airForces: any[];
  navalForces: any[];
  armyForces: any[];
}

const FLAGS: Record<string, string> = {
  USA: '🇺🇸', CHN: '🇨🇳', RUS: '🇷🇺', IND: '🇮🇳', PAK: '🇵🇰',
  ISR: '🇮🇱', GBR: '🇬🇧', FRA: '🇫🇷', JPN: '🇯🇵', KOR: '🇰🇷'
};

const NAMES: Record<string, string> = {
  USA: 'United States', CHN: 'China', RUS: 'Russia', IND: 'India', PAK: 'Pakistan',
  ISR: 'Israel', GBR: 'United Kingdom', FRA: 'France', JPN: 'Japan', KOR: 'South Korea'
};

type Branch = 'ARMY' | 'NAVY' | 'AIR FORCE';

export const ForceInventoryBrowser: React.FC<Props> = ({ airForces, navalForces, armyForces }) => {
  const countries = Object.keys(FLAGS);
  const [selected, setSelected] = useState('USA');
  const [compareWith, setCompareWith] = useState<string | null>(null);
  const [branch, setBranch] = useState<Branch>('ARMY');
  const [search, setSearch] = useState('');
  const [compareMode, setCompareMode] = useState(false);

  const getArmy = (cc: string) => armyForces.find((a: any) => a.country_code === cc);
  const getNavy = (cc: string) => navalForces.find((n: any) => n.country_code === cc);
  const getAir = (cc: string) => airForces.find((a: any) => a.country_code === cc);

  const renderArmyCards = (army: any) => {
    if (!army) return <div className="text-body-mid text-xs">No data</div>;
    const items: { name: string; type: string; quantity: number; detail: string }[] = [];
    army.main_battle_tanks?.forEach((t: any) => items.push({ name: t.name, type: 'MBT', quantity: t.quantity, detail: t.generation }));
    army.ifvs?.forEach((t: any) => items.push({ name: t.name, type: 'IFV', quantity: t.quantity, detail: '' }));
    army.apcs?.forEach((t: any) => items.push({ name: t.name, type: 'APC', quantity: t.quantity, detail: '' }));
    army.self_propelled_artillery?.forEach((t: any) => items.push({ name: t.name, type: 'SPG', quantity: t.quantity, detail: `${t.caliber_mm}mm` }));
    army.towed_artillery?.forEach((t: any) => items.push({ name: t.name, type: 'Towed', quantity: t.quantity, detail: '' }));
    army.mlrs?.forEach((t: any) => items.push({ name: t.name, type: 'MLRS', quantity: t.quantity, detail: `${t.rocket_caliber_mm}mm` }));
    army.air_defense?.forEach((t: any) => items.push({ name: t.name, type: 'AD', quantity: t.quantity, detail: `${t.range_km}km` }));
    army.attack_helicopters?.forEach((t: any) => items.push({ name: t.name, type: 'Helo', quantity: t.quantity, detail: '' }));
    return renderItems(items);
  };

  const renderNavyCards = (navy: any) => {
    if (!navy) return <div className="text-body-mid text-xs">No data</div>;
    const items: { name: string; type: string; quantity: number; detail: string }[] = [];
    navy.aircraft_carriers?.forEach((s: any) => items.push({ name: s.name, type: 'CV', quantity: 1, detail: `${s.displacement_tons.toLocaleString()}t` }));
    navy.submarines?.forEach((s: any) => items.push({ name: s.name, type: s.type === 'nuclear_ballistic' ? 'SSBN' : s.type === 'nuclear_attack' ? 'SSN' : 'SSK', quantity: 1, detail: `${s.displacement_tons.toLocaleString()}t` }));
    navy.destroyers?.forEach((s: any) => items.push({ name: s.name, type: 'DDG', quantity: 1, detail: `${s.displacement_tons.toLocaleString()}t` }));
    navy.frigates?.forEach((s: any) => items.push({ name: s.name, type: 'FFG', quantity: 1, detail: `${s.displacement_tons.toLocaleString()}t` }));
    navy.corvettes?.forEach((s: any) => items.push({ name: s.name, type: 'Corvette', quantity: 1, detail: `${s.displacement_tons.toLocaleString()}t` }));
    navy.amphibious?.forEach((s: any) => items.push({ name: s.name, type: 'Amphib', quantity: 1, detail: `${s.displacement_tons.toLocaleString()}t` }));
    return renderItems(items);
  };

  const renderAirCards = (air: any) => {
    if (!air) return <div className="text-body-mid text-xs">No data</div>;
    const items: { name: string; type: string; quantity: number; detail: string }[] = [];
    air.fighters?.forEach((f: any) => items.push({ name: f.name, type: `${f.generation} Fighter`, quantity: f.quantity, detail: `Mach ${f.max_speed_mach}` }));
    air.bombers?.forEach((b: any) => items.push({ name: b.name, type: 'Bomber', quantity: b.quantity, detail: `${b.combat_radius_km}km` }));
    air.transport?.forEach((t: any) => items.push({ name: t.name, type: 'Transport', quantity: t.quantity, detail: `${(t.payload_kg / 1000).toFixed(0)}t` }));
    air.helicopters?.forEach((h: any) => items.push({ name: h.name, type: h.type, quantity: h.quantity, detail: '' }));
    air.uavs?.forEach((u: any) => items.push({ name: u.name, type: `UAV (${u.type})`, quantity: u.quantity, detail: `${u.endurance_hours}h` }));
    air.awacs?.forEach((a: any) => items.push({ name: a.name, type: 'AWACS', quantity: a.quantity, detail: '' }));
    air.tankers?.forEach((t: any) => items.push({ name: t.name, type: 'Tanker', quantity: t.quantity, detail: '' }));
    return renderItems(items);
  };

  const renderItems = (items: { name: string; type: string; quantity: number; detail: string }[]) => {
    const filtered = search
      ? items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) || i.type.toLowerCase().includes(search.toLowerCase()))
      : items;
    const sorted = [...filtered].sort((a, b) => b.quantity - a.quantity);
    const maxQty = Math.max(...sorted.map(i => i.quantity), 1);

    return (
      <div className="space-y-1.5">
        {sorted.map((item, i) => (
          <div key={i} className="flex items-center gap-3 p-2 bg-canvas-card/20 border border-hairline/50 rounded hover:border-hairline transition-colors">
            <span className="text-[11px] font-normal text-cyan-600 bg-cyan-950/20 border border-cyan-900/30 px-1.5 py-0.5 rounded w-20 text-center shrink-0 uppercase truncate">{item.type}</span>
            <div className="flex-1 min-w-0">
              <span className="text-[11px] font-normal text-body block truncate">{item.name}</span>
              {item.detail && <span className="text-[11px] text-body-mid">{item.detail}</span>}
            </div>
            <div className="w-32 shrink-0">
              <div className="h-1 bg-canvas-card rounded-full overflow-hidden">
                <div className="h-full bg-accent-breeze transition-all duration-500" style={{ width: `${(item.quantity / maxQty) * 100}%` }} />
              </div>
            </div>
            <span className="text-[11px] font-normal text-ink w-12 text-right shrink-0">{item.quantity.toLocaleString()}</span>
          </div>
        ))}
        {sorted.length === 0 && <div className="text-slate-700 text-[11px] text-center py-4">No matching equipment</div>}
      </div>
    );
  };

  const getSummary = (cc: string) => {
    const army = getArmy(cc);
    const navy = getNavy(cc);
    const air = getAir(cc);
    return {
      personnel: (army?.active_personnel || 0) + (army?.reserve_personnel || 0),
      tanks: army?.main_battle_tanks?.reduce((a: number, t: any) => a + t.quantity, 0) || 0,
      aircraft: air?.total_aircraft || 0,
      vessels: navy?.total_vessels || 0
    };
  };

  const renderCountryPanel = (cc: string) => {
    const s = getSummary(cc);
    return (
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-4">
          <span className="text-2xl">{FLAGS[cc]}</span>
          <div>
            <span className="text-sm font-normal text-ink uppercase">{NAMES[cc]}</span>
            <div className="flex gap-4 mt-1">
              <span className="text-[11px] text-body-mid"><b className="text-ink">{s.personnel.toLocaleString()}</b> Personnel</span>
              <span className="text-[11px] text-body-mid"><b className="text-ink">{s.tanks.toLocaleString()}</b> MBTs</span>
              <span className="text-[11px] text-body-mid"><b className="text-ink">{s.aircraft.toLocaleString()}</b> Aircraft</span>
              <span className="text-[11px] text-body-mid"><b className="text-ink">{s.vessels.toLocaleString()}</b> Vessels</span>
            </div>
          </div>
        </div>
        {branch === 'ARMY' && renderArmyCards(getArmy(cc))}
        {branch === 'NAVY' && renderNavyCards(getNavy(cc))}
        {branch === 'AIR FORCE' && renderAirCards(getAir(cc))}
      </div>
    );
  };

  return (
    <div className="w-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden">
      <div className="p-4 bg-canvas-soft border-b border-hairline flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FilterSelect label="Select primary country" value={selected} onChange={e => setSelected(e.target.value)}
            className="bg-slate-950 text-xs px-3 py-1.5">
            {countries.map(cc => <option key={cc} value={cc}>{FLAGS[cc]} {NAMES[cc]}</option>)}
          </FilterSelect>
          <label className="flex items-center gap-2 text-[11px] text-body-mid font-normal uppercase cursor-pointer">
            <input type="checkbox" checked={compareMode} onChange={e => { setCompareMode(e.target.checked); if (!e.target.checked) setCompareWith(null); else setCompareWith(countries.find(c => c !== selected) || null); }}
              className="accent-cyan-500" />
            Compare
          </label>
          {compareMode && (
            <FilterSelect label="Select comparison country" value={compareWith || ''} onChange={e => setCompareWith(e.target.value)}
              className="bg-slate-950 text-xs px-3 py-1.5">
              {countries.filter(c => c !== selected).map(cc => <option key={cc} value={cc}>{FLAGS[cc]} {NAMES[cc]}</option>)}
            </FilterSelect>
          )}
        </div>
        <div className="flex items-center gap-3">
          <input type="text" aria-label="Search equipment" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search equipment..."
            className="bg-slate-950 border border-hairline text-[11px] text-ink px-3 py-1.5 rounded w-48" />
          <div className="flex gap-1">
            {(['ARMY', 'NAVY', 'AIR FORCE'] as Branch[]).map(b => (
              <button key={b} onClick={() => setBranch(b)}
                className={`px-3 py-1.5 text-[11px] font-normal uppercase border rounded transition-all ${branch === b ? 'bg-canvas-soft border-cyan-600 text-accent-breeze' : 'border-hairline text-body-mid hover:text-ink'}`}>
                {b}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className={`flex gap-8 ${compareMode ? '' : ''}`}>
          {renderCountryPanel(selected)}
          {compareMode && compareWith && (
            <>
              <div className="w-[1px] bg-slate-800 shrink-0" />
              {renderCountryPanel(compareWith)}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
