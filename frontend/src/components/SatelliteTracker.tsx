'use client'

import React, { useState, useEffect } from 'react';

interface Satellite {
  name: string; norad_id: string; country: string;
  type: 'reconnaissance' | 'communications' | 'navigation' | 'early_warning' | 'elint' | 'weather';
  orbit: 'LEO' | 'MEO' | 'GEO' | 'HEO' | 'SSO';
  altitude_km: number; period_minutes: number; inclination_deg: number;
  status: 'operational' | 'partially_operational' | 'defunct';
}

interface Props { satellites: Satellite[]; }

const COUNTRY_COLORS: Record<string, string> = {
  USA: '#3b82f6', RUS: '#ef4444', CHN: '#eab308', IND: '#f97316',
  ISR: '#22c55e', FRA: '#a855f7', DEU: '#6366f1'
};

const TYPE_LABELS: Record<string, string> = {
  reconnaissance: 'RECON', communications: 'COMMS', navigation: 'NAV',
  early_warning: 'EW', elint: 'ELINT', weather: 'WX'
};

const ORBIT_RADII: Record<string, number> = { LEO: 140, SSO: 155, MEO: 200, HEO: 230, GEO: 260 };

export const SatelliteTracker: React.FC<Props> = ({ satellites }) => {
  const [selected, setSelected] = useState<string | null>(null);
  const [filterCountry, setFilterCountry] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [filterOrbit, setFilterOrbit] = useState('ALL');
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setRotation(r => (r + 0.15) % 360), 50);
    return () => clearInterval(id);
  }, []);

  const countries = ['ALL', ...Array.from(new Set(satellites.map(s => s.country)))];
  const types = ['ALL', ...Array.from(new Set(satellites.map(s => s.type)))];
  const orbits = ['ALL', ...Array.from(new Set(satellites.map(s => s.orbit)))];

  const filtered = satellites.filter(s =>
    (filterCountry === 'ALL' || s.country === filterCountry) &&
    (filterType === 'ALL' || s.type === filterType) &&
    (filterOrbit === 'ALL' || s.orbit === filterOrbit)
  );

  const selectedSat = satellites.find(s => s.norad_id === selected);

  // Compute positions around orbit rings
  const satPositions = filtered.map((sat, i) => {
    const orbitR = ORBIT_RADII[sat.orbit] || 160;
    const sameOrbit = filtered.filter(s => (ORBIT_RADII[s.orbit] || 160) === orbitR);
    const idx = sameOrbit.indexOf(sat);
    const angleStep = 360 / Math.max(sameOrbit.length, 1);
    const isLEO = sat.orbit === 'LEO' || sat.orbit === 'SSO';
    const angle = (idx * angleStep + (isLEO ? rotation : 0)) * Math.PI / 180;
    return {
      sat,
      x: 300 + orbitR * Math.cos(angle),
      y: 300 + orbitR * Math.sin(angle)
    };
  });

  const countBy = (key: 'country' | 'type' | 'orbit') => {
    const c: Record<string, number> = {};
    satellites.forEach(s => { c[s[key]] = (c[s[key]] || 0) + 1; });
    return c;
  };

  return (
    <div className="font-mono bg-canvas border border-hairline rounded-sm overflow-hidden">
      {/* Filters */}
      <div className="p-3 bg-canvas-soft border-b border-hairline flex items-center gap-4 flex-wrap">
        <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">Filters:</span>
        <select aria-label="Filter satellites by country" value={filterCountry} onChange={e => setFilterCountry(e.target.value)} className="bg-slate-950 border border-hairline text-[11px] text-ink px-2 py-1 rounded">
          {countries.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select aria-label="Filter satellites by type" value={filterType} onChange={e => setFilterType(e.target.value)} className="bg-slate-950 border border-hairline text-[11px] text-ink px-2 py-1 rounded">
          {types.map(t => <option key={t} value={t}>{t === 'ALL' ? 'ALL' : TYPE_LABELS[t] || t}</option>)}
        </select>
        <select aria-label="Filter satellites by orbit" value={filterOrbit} onChange={e => setFilterOrbit(e.target.value)} className="bg-slate-950 border border-hairline text-[11px] text-ink px-2 py-1 rounded">
          {orbits.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <span className="ml-auto text-[11px] text-body-mid">{filtered.length} satellites tracked</span>
      </div>

      <div className="flex">
        {/* SVG Orbital Display */}
        <div className="flex-1 p-4">
          <svg width="600" height="600" viewBox="0 0 600 600" className="mx-auto">
            {/* Background */}
            <rect width="600" height="600" fill="#050508" />
            {/* Grid lines */}
            {[100, 200, 300, 400, 500].map(v => (
              <React.Fragment key={v}>
                <line x1={v} y1={0} x2={v} y2={600} stroke="#0f172a" strokeWidth="0.5" />
                <line x1={0} y1={v} x2={600} y2={v} stroke="#0f172a" strokeWidth="0.5" />
              </React.Fragment>
            ))}
            {/* Earth */}
            <circle cx="300" cy="300" r="60" fill="#0c1e3a" stroke="#1e3a5f" strokeWidth="1" />
            <text x="300" y="304" textAnchor="middle" fill="#334155" fontSize="11" fontFamily="monospace" fontWeight="bold">EARTH</text>
            {/* Orbit rings */}
            {Object.entries(ORBIT_RADII).map(([orbit, r]) => (
              <React.Fragment key={orbit}>
                <circle cx="300" cy="300" r={r} fill="none" stroke="#1e293b" strokeWidth="0.5" strokeDasharray="4,4" />
                <text x={300 + r + 5} y={298} fill="#334155" fontSize="11" fontFamily="monospace">{orbit}</text>
              </React.Fragment>
            ))}
            {/* Satellite dots */}
            {satPositions.map(({ sat, x, y }) => {
              const color = COUNTRY_COLORS[sat.country] || '#6b7280';
              const isSelected = selected === sat.norad_id;
              return (
                <g key={sat.norad_id} onClick={e => { e.stopPropagation(); setSelected(isSelected ? null : sat.norad_id); }}
                  className="cursor-pointer">
                  {isSelected && <circle cx={x} cy={y} r="12" fill="none" stroke={color} strokeWidth="1" opacity="0.5" />}
                  <circle cx={x} cy={y} r={isSelected ? 5 : 3.5}
                    fill={sat.status === 'defunct' ? '#374151' : color}
                    stroke={isSelected ? '#ffffff' : 'none'} strokeWidth="1"
                    opacity={sat.status === 'defunct' ? 0.4 : 0.9} />
                  {isSelected && (
                    <text x={x + 8} y={y + 3} fill="#e2e8f0" fontSize="11" fontFamily="monospace">{sat.name.split('(')[0].trim()}</text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Detail / Summary Panel */}
        <div className="w-64 shrink-0 border-l border-hairline p-3 space-y-3 overflow-y-auto">
          {selectedSat ? (
            <div className="space-y-2">
              <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block">Selected Satellite</span>
              <h4 className="text-xs font-normal text-ink">{selectedSat.name}</h4>
              <div className="space-y-1">
                {[
                  ['NORAD ID', selectedSat.norad_id],
                  ['Country', selectedSat.country],
                  ['Type', TYPE_LABELS[selectedSat.type] || selectedSat.type],
                  ['Orbit', selectedSat.orbit],
                  ['Altitude', `${selectedSat.altitude_km} km`],
                  ['Period', `${selectedSat.period_minutes} min`],
                  ['Inclination', `${selectedSat.inclination_deg}°`],
                  ['Status', selectedSat.status],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between text-[11px]">
                    <span className="text-body-mid">{label}</span>
                    <span className={`font-normal ${selectedSat.status === 'defunct' ? 'text-hostile' : 'text-ink'}`}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block">Constellation Summary</span>
              <div className="space-y-3">
                <div>
                  <span className="text-[11px] text-body-mid uppercase block mb-1">By Country</span>
                  {Object.entries(countBy('country')).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-2 mb-0.5">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COUNTRY_COLORS[k] || '#6b7280' }} />
                      <span className="text-[11px] text-body flex-1">{k}</span>
                      <span className="text-[11px] font-normal text-ink">{v}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <span className="text-[11px] text-body-mid uppercase block mb-1">By Type</span>
                  {Object.entries(countBy('type')).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-body">{TYPE_LABELS[k] || k}</span>
                      <span className="font-normal text-ink">{v}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <span className="text-[11px] text-body-mid uppercase block mb-1">By Orbit</span>
                  {Object.entries(countBy('orbit')).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                    <div key={k} className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-body">{k}</span>
                      <span className="font-normal text-ink">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
