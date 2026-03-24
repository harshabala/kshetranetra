'use client'

import React, { useState } from 'react';

const STEPS = ['THEATER', 'BELLIGERENTS', 'FORCES', 'OBJECTIVES', 'CONSTRAINTS', 'REVIEW'] as const;
type Step = typeof STEPS[number];

const REGIONS = ['Indo-Pacific', 'Europe', 'Middle East', 'South Asia', 'East Asia', 'Africa', 'Arctic', 'Americas'];
const TERRAINS = ['Desert', 'Arctic', 'Jungle', 'Mountain', 'Urban', 'Plains', 'Littoral', 'Archipelago'];
const WEATHER = ['Clear', 'Rain', 'Snow', 'Sandstorm', 'Fog', 'Monsoon', 'Extreme Cold', 'Extreme Heat'];
const COUNTRIES = [
  { code: 'USA', name: 'United States', flag: '🇺🇸' }, { code: 'CHN', name: 'China', flag: '🇨🇳' },
  { code: 'RUS', name: 'Russia', flag: '🇷🇺' }, { code: 'IND', name: 'India', flag: '🇮🇳' },
  { code: 'PAK', name: 'Pakistan', flag: '🇵🇰' }, { code: 'GBR', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'FRA', name: 'France', flag: '🇫🇷' }, { code: 'JPN', name: 'Japan', flag: '🇯🇵' },
  { code: 'KOR', name: 'South Korea', flag: '🇰🇷' }, { code: 'ISR', name: 'Israel', flag: '🇮🇱' },
  { code: 'TUR', name: 'Turkey', flag: '🇹🇷' }, { code: 'IRN', name: 'Iran', flag: '🇮🇷' },
  { code: 'AUS', name: 'Australia', flag: '🇦🇺' }, { code: 'DEU', name: 'Germany', flag: '🇩🇪' },
  { code: 'TWN', name: 'Taiwan', flag: '🇹🇼' }, { code: 'PRK', name: 'North Korea', flag: '🇰🇵' },
];
const FORCE_PRESETS = ['Light Infantry', 'Mechanized', 'Armored', 'Air Superiority', 'Naval Task Force', 'Combined Arms', 'Custom'];
const OBJECTIVES = ['Defend Territory', 'Capture Objective', 'Destroy Forces', 'Establish Air Superiority', 'Naval Blockade', 'Counter-Insurgency'];
const ROE_LEVELS = ['Weapons Free', 'Weapons Tight', 'Weapons Hold'];
const NUCLEAR_THRESHOLDS = ['None', 'Last Resort', 'Tactical', 'Strategic'];
const CIV_LEVELS = ['None', 'Low', 'Medium', 'High', 'Dense Urban'];

interface ScenarioState {
  region: string; terrain: string; weather: string;
  sideA: string[]; sideB: string[]; allianceInvolvement: boolean;
  forceA: string; forceB: string;
  objectiveA: string; objectiveB: string;
  roe: string; nuclearThreshold: string; civilianPresence: string;
}

export const ScenarioBuilder: React.FC<{ onPresetLoad?: (preset: Partial<ScenarioState>) => void; preset?: Partial<ScenarioState> }> = ({ preset }) => {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<ScenarioState>({
    region: preset?.region || '', terrain: preset?.terrain || '', weather: preset?.weather || 'Clear',
    sideA: preset?.sideA || [], sideB: preset?.sideB || [],
    allianceInvolvement: preset?.allianceInvolvement || false,
    forceA: preset?.forceA || '', forceB: preset?.forceB || '',
    objectiveA: preset?.objectiveA || '', objectiveB: preset?.objectiveB || '',
    roe: preset?.roe || 'Weapons Tight', nuclearThreshold: preset?.nuclearThreshold || 'None',
    civilianPresence: preset?.civilianPresence || 'Low',
  });

  const update = (key: keyof ScenarioState, val: any) => setState(s => ({ ...s, [key]: val }));
  const toggleCountry = (side: 'sideA' | 'sideB', code: string) => {
    setState(s => {
      const list = s[side];
      return { ...s, [side]: list.includes(code) ? list.filter(c => c !== code) : [...list, code] };
    });
  };

  const applyPreset = (p: Partial<ScenarioState>) => {
    setState(s => ({ ...s, ...p }));
    setStep(5); // jump to review
  };

  const getCountryName = (code: string) => COUNTRIES.find(c => c.code === code)?.flag + ' ' + (COUNTRIES.find(c => c.code === code)?.name || code);

  return (
    <div className="bg-[#0A0A0F] border border-slate-800 rounded-lg overflow-hidden font-mono w-full">
      {/* Progress Bar */}
      <div className="p-4 bg-slate-900/50 border-b border-slate-800">
        <div className="flex items-center gap-1 mb-2">
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <button onClick={() => setStep(i)}
                className={`px-2 py-1 text-[8px] font-black uppercase rounded transition-all ${
                  i === step ? 'bg-cyan-900/40 text-cyan-400 border border-cyan-700' :
                  i < step ? 'bg-green-900/20 text-green-500 border border-green-800' :
                  'text-slate-700 border border-slate-800'}`}>
                {i < step ? '✓' : i + 1}. {s}
              </button>
              {i < STEPS.length - 1 && <div className={`flex-1 h-[1px] ${i < step ? 'bg-green-800' : 'bg-slate-800'}`} />}
            </React.Fragment>
          ))}
        </div>
        <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
          <div className="h-full bg-cyan-500 transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div className="p-6 min-h-[400px]">
        {/* Step 1: THEATER */}
        {step === 0 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase">Select Theater of Operations</h3>
            <div>
              <span className="text-[8px] text-slate-600 font-black uppercase block mb-2">Region</span>
              <div className="flex flex-wrap gap-2">{REGIONS.map(r => (
                <button key={r} onClick={() => update('region', r)}
                  className={`px-3 py-1.5 text-[9px] font-bold border rounded transition-all ${state.region === r ? 'bg-cyan-900/30 border-cyan-600 text-cyan-400' : 'border-slate-800 text-slate-600 hover:text-white'}`}>{r}</button>
              ))}</div>
            </div>
            <div>
              <span className="text-[8px] text-slate-600 font-black uppercase block mb-2">Terrain</span>
              <div className="flex flex-wrap gap-2">{TERRAINS.map(t => (
                <button key={t} onClick={() => update('terrain', t)}
                  className={`px-3 py-1.5 text-[9px] font-bold border rounded transition-all ${state.terrain === t ? 'bg-cyan-900/30 border-cyan-600 text-cyan-400' : 'border-slate-800 text-slate-600 hover:text-white'}`}>{t}</button>
              ))}</div>
            </div>
            <div>
              <span className="text-[8px] text-slate-600 font-black uppercase block mb-2">Weather</span>
              <div className="flex flex-wrap gap-2">{WEATHER.map(w => (
                <button key={w} onClick={() => update('weather', w)}
                  className={`px-3 py-1.5 text-[9px] font-bold border rounded transition-all ${state.weather === w ? 'bg-cyan-900/30 border-cyan-600 text-cyan-400' : 'border-slate-800 text-slate-600 hover:text-white'}`}>{w}</button>
              ))}</div>
            </div>
          </div>
        )}

        {/* Step 2: BELLIGERENTS */}
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase">Select Belligerents</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <span className="text-[8px] text-blue-400 font-black uppercase block mb-2">Side A (Blue Force)</span>
                <div className="flex flex-wrap gap-1">{COUNTRIES.map(c => (
                  <button key={c.code} onClick={() => toggleCountry('sideA', c.code)}
                    className={`px-2 py-1 text-[8px] border rounded ${state.sideA.includes(c.code) ? 'bg-blue-900/30 border-blue-600 text-blue-400' : 'border-slate-800 text-slate-600'}`}>
                    {c.flag} {c.code}
                  </button>
                ))}</div>
              </div>
              <div>
                <span className="text-[8px] text-red-400 font-black uppercase block mb-2">Side B (Red Force)</span>
                <div className="flex flex-wrap gap-1">{COUNTRIES.map(c => (
                  <button key={c.code} onClick={() => toggleCountry('sideB', c.code)}
                    className={`px-2 py-1 text-[8px] border rounded ${state.sideB.includes(c.code) ? 'bg-red-900/30 border-red-600 text-red-400' : 'border-slate-800 text-slate-600'}`}>
                    {c.flag} {c.code}
                  </button>
                ))}</div>
              </div>
            </div>
            <label className="flex items-center gap-2 text-[9px] text-slate-400 cursor-pointer">
              <input type="checkbox" checked={state.allianceInvolvement} onChange={e => update('allianceInvolvement', e.target.checked)} className="accent-cyan-500" />
              Enable alliance involvement (NATO/CSTO/SCO automatic activation)
            </label>
          </div>
        )}

        {/* Step 3: FORCES */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase">Force Composition</h3>
            <div className="grid grid-cols-2 gap-6">
              {['A', 'B'].map(side => (
                <div key={side}>
                  <span className={`text-[8px] font-black uppercase block mb-2 ${side === 'A' ? 'text-blue-400' : 'text-red-400'}`}>
                    Side {side} Force Preset
                  </span>
                  <div className="space-y-1">{FORCE_PRESETS.map(f => (
                    <button key={f} onClick={() => update(side === 'A' ? 'forceA' : 'forceB', f)}
                      className={`w-full text-left px-3 py-2 text-[9px] font-bold border rounded transition-all ${
                        (side === 'A' ? state.forceA : state.forceB) === f
                          ? `${side === 'A' ? 'bg-blue-900/30 border-blue-600 text-blue-400' : 'bg-red-900/30 border-red-600 text-red-400'}`
                          : 'border-slate-800 text-slate-600 hover:text-white'}`}>{f}</button>
                  ))}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: OBJECTIVES */}
        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase">Set Objectives</h3>
            <div className="grid grid-cols-2 gap-6">
              {['A', 'B'].map(side => (
                <div key={side}>
                  <span className={`text-[8px] font-black uppercase block mb-2 ${side === 'A' ? 'text-blue-400' : 'text-red-400'}`}>
                    Side {side} Objective
                  </span>
                  <div className="space-y-1">{OBJECTIVES.map(o => (
                    <button key={o} onClick={() => update(side === 'A' ? 'objectiveA' : 'objectiveB', o)}
                      className={`w-full text-left px-3 py-2 text-[9px] font-bold border rounded transition-all ${
                        (side === 'A' ? state.objectiveA : state.objectiveB) === o
                          ? `${side === 'A' ? 'bg-blue-900/30 border-blue-600 text-blue-400' : 'bg-red-900/30 border-red-600 text-red-400'}`
                          : 'border-slate-800 text-slate-600 hover:text-white'}`}>{o}</button>
                  ))}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Step 5: CONSTRAINTS */}
        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase">Rules & Constraints</h3>
            <div>
              <span className="text-[8px] text-slate-600 font-black uppercase block mb-2">Rules of Engagement</span>
              <div className="flex gap-2">{ROE_LEVELS.map(r => (
                <button key={r} onClick={() => update('roe', r)}
                  className={`px-4 py-2 text-[9px] font-bold border rounded transition-all ${state.roe === r
                    ? (r === 'Weapons Free' ? 'bg-red-900/30 border-red-600 text-red-400' : r === 'Weapons Tight' ? 'bg-amber-900/30 border-amber-600 text-amber-400' : 'bg-green-900/30 border-green-600 text-green-400')
                    : 'border-slate-800 text-slate-600 hover:text-white'}`}>{r}</button>
              ))}</div>
            </div>
            <div>
              <span className="text-[8px] text-slate-600 font-black uppercase block mb-2">Nuclear Threshold</span>
              <div className="flex gap-2">{NUCLEAR_THRESHOLDS.map(n => (
                <button key={n} onClick={() => update('nuclearThreshold', n)}
                  className={`px-4 py-2 text-[9px] font-bold border rounded transition-all ${state.nuclearThreshold === n
                    ? 'bg-purple-900/30 border-purple-600 text-purple-400' : 'border-slate-800 text-slate-600 hover:text-white'}`}>{n === 'None' ? '☮️ ' + n : '☢️ ' + n}</button>
              ))}</div>
            </div>
            <div>
              <span className="text-[8px] text-slate-600 font-black uppercase block mb-2">Civilian Presence</span>
              <div className="flex gap-2">{CIV_LEVELS.map(c => (
                <button key={c} onClick={() => update('civilianPresence', c)}
                  className={`px-4 py-2 text-[9px] font-bold border rounded transition-all ${state.civilianPresence === c ? 'bg-cyan-900/30 border-cyan-600 text-cyan-400' : 'border-slate-800 text-slate-600 hover:text-white'}`}>{c}</button>
              ))}</div>
            </div>
          </div>
        )}

        {/* Step 6: REVIEW */}
        {step === 5 && (
          <div className="space-y-4">
            <h3 className="text-sm font-black text-white uppercase">Scenario Review</h3>
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Theater', `${state.region} — ${state.terrain}`],
                ['Weather', state.weather],
                ['Side A (Blue)', state.sideA.map(c => getCountryName(c)).join(', ') || 'None'],
                ['Side B (Red)', state.sideB.map(c => getCountryName(c)).join(', ') || 'None'],
                ['Alliance Involvement', state.allianceInvolvement ? 'ENABLED' : 'DISABLED'],
                ['Blue Force', state.forceA || 'Not set'],
                ['Red Force', state.forceB || 'Not set'],
                ['Blue Objective', state.objectiveA || 'Not set'],
                ['Red Objective', state.objectiveB || 'Not set'],
                ['ROE', state.roe],
                ['Nuclear Threshold', state.nuclearThreshold],
                ['Civilian Presence', state.civilianPresence],
              ].map(([label, val]) => (
                <div key={label} className="p-3 bg-slate-900/20 border border-slate-800 rounded">
                  <span className="text-[7px] text-slate-600 font-black uppercase block">{label}</span>
                  <span className="text-[10px] text-white font-bold">{val}</span>
                </div>
              ))}
            </div>
            <button className="w-full py-3 bg-red-900/30 border border-red-700 rounded text-red-400 text-xs font-black uppercase tracking-widest hover:bg-red-900/50 transition-all animate-pulse">
              🚀 LAUNCH SIMULATION
            </button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="p-4 border-t border-slate-800 flex justify-between">
        <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}
          className={`px-4 py-2 text-[9px] font-black uppercase border rounded ${step === 0 ? 'border-slate-900 text-slate-800' : 'border-slate-700 text-slate-400 hover:text-white'}`}>
          ← Back
        </button>
        {step < 5 && (
          <button onClick={() => setStep(step + 1)}
            className="px-4 py-2 text-[9px] font-black uppercase border border-cyan-700 text-cyan-400 rounded hover:bg-cyan-900/30">
            Next →
          </button>
        )}
      </div>
    </div>
  );
};
