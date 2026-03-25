'use client';

import React, { useState } from 'react';

interface Base { name: string; country: string; host_country: string; type: 'naval' | 'air' | 'army' | 'joint' | 'logistics'; personnel: number; key_assets: string[]; lat: number; lng: number; }

const TYPE_COLORS: Record<string, string> = { naval: '#0088ff', air: '#00e5ff', army: '#00ff41', joint: '#ffbf00', logistics: '#888' };

const BASES: Base[] = [
  { name: 'Camp Humphreys', country: 'USA', host_country: 'KOR', type: 'army', personnel: 26000, key_assets: ['2nd Infantry Division', 'THAAD battery', 'AH-64 Apache'], lat: 36.96, lng: 127.03 },
  { name: 'Yokosuka Naval Base', country: 'USA', host_country: 'JPN', type: 'naval', personnel: 11000, key_assets: ['USS Ronald Reagan CSG', '7th Fleet HQ', 'Aegis destroyers'], lat: 35.29, lng: 139.67 },
  { name: 'Kadena Air Base', country: 'USA', host_country: 'JPN', type: 'air', personnel: 18000, key_assets: ['F-15C/D Eagles', 'KC-135 tankers', 'E-3 AWACS', 'MQ-9 Reaper'], lat: 26.35, lng: 127.77 },
  { name: 'Diego Garcia', country: 'USA', host_country: 'IOT', type: 'joint', personnel: 3000, key_assets: ['B-2 Spirit bombers', 'Prepositioned ships', 'SIGINT station'], lat: -7.32, lng: 72.42 },
  { name: 'Ramstein Air Base', country: 'USA', host_country: 'DEU', type: 'air', personnel: 9000, key_assets: ['USAFE HQ', 'C-17 Globemaster', 'C-130J Hercules', 'Ukraine aid coordination'], lat: 49.44, lng: 7.60 },
  { name: 'Al Udeid Air Base', country: 'USA', host_country: 'QAT', type: 'air', personnel: 11000, key_assets: ['CENTCOM Forward HQ', 'B-52H bombers', 'KC-10 tankers', 'MQ-9 Reaper'], lat: 25.12, lng: 51.31 },
  { name: 'Camp Lemonnier', country: 'USA', host_country: 'DJI', type: 'joint', personnel: 4000, key_assets: ['CJTF-Horn of Africa', 'MQ-9 Reaper', 'SOF contingent'], lat: 11.55, lng: 43.15 },
  { name: 'Tartus Naval Facility', country: 'RUS', host_country: 'SYR', type: 'naval', personnel: 1700, key_assets: ['Mediterranean Fleet ships', 'AD systems', 'Submarine berths'], lat: 34.89, lng: 35.87 },
  { name: 'Hmeimim Air Base', country: 'RUS', host_country: 'SYR', type: 'air', personnel: 2500, key_assets: ['Su-35S', 'Su-34', 'S-400 battery', 'Pantsir-S1'], lat: 35.41, lng: 35.95 },
  { name: 'Yulin Naval Base', country: 'CHN', host_country: 'CHN', type: 'naval', personnel: 10000, key_assets: ['SSBN pens', 'Type 055 destroyers', 'Underground facilities'], lat: 18.22, lng: 109.55 },
  { name: 'Djibouti Support Base', country: 'CHN', host_country: 'DJI', type: 'logistics', personnel: 2000, key_assets: ['PLA Support Base', 'Naval berths', 'Helicopter pad'], lat: 11.59, lng: 43.11 },
  { name: 'INS Kadamba', country: 'IND', host_country: 'IND', type: 'naval', personnel: 8000, key_assets: ['Western Fleet ships', 'INS Vikramaditya', 'Submarine base'], lat: 14.80, lng: 74.11 },
  { name: 'RAF Akrotiri', country: 'GBR', host_country: 'CYP', type: 'air', personnel: 3500, key_assets: ['RAF Typhoon FGR4', 'SIGINT station', 'Special forces'], lat: 34.58, lng: 32.97 },
  { name: 'Djibouti (French)', country: 'FRA', host_country: 'DJI', type: 'joint', personnel: 1450, key_assets: ['Mirage 2000', 'AMX-10RC', 'Foreign Legion'], lat: 11.55, lng: 43.14 },
];

export default function ForcePosturePage() {
  const [selectedBase, setSelectedBase] = useState<Base | null>(null);
  const [filterCountry, setFilterCountry] = useState('');
  const countries = Array.from(new Set(BASES.map((b) => b.country))).sort();
  const filtered = filterCountry ? BASES.filter((b) => b.country === filterCountry) : BASES;

  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#00ff41', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>GLOBAL FORCE POSTURE</h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>Overseas military bases and forward deployment</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'BASES TRACKED', value: BASES.length, color: '#00ff41' },
          { label: 'TOTAL PERSONNEL', value: BASES.reduce((s, b) => s + b.personnel, 0).toLocaleString(), color: '#ffbf00' },
          { label: 'OPERATING NATIONS', value: countries.length, color: '#00e5ff' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#111', border: '1px solid #ffffff08', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 16 }}>
        <select value={filterCountry} onChange={(e) => setFilterCountry(e.target.value)} style={{ background: '#111', color: '#00ff41', border: '1px solid #00ff4133', borderRadius: 4, padding: '6px 8px', fontFamily: 'monospace', fontSize: 11, cursor: 'pointer' }}>
          <option value="">All Countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: 12 }}>
        {filtered.map((base) => {
          const color = TYPE_COLORS[base.type];
          const isSelected = selectedBase?.name === base.name;
          return (
            <div key={base.name} onClick={() => setSelectedBase(isSelected ? null : base)} style={{ background: '#111', border: `1px solid ${color}33`, borderRadius: 8, padding: 16, cursor: 'pointer', borderLeft: `4px solid ${color}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ color: '#e0e0e0', fontSize: 13, fontWeight: 'bold' }}>{base.name}</span>
                <span style={{ background: color + '22', color, padding: '1px 8px', borderRadius: 3, fontSize: 9, textTransform: 'uppercase' }}>{base.type}</span>
              </div>
              <div style={{ color: '#888', fontSize: 10, marginBottom: 6 }}>
                {base.country} force in {base.host_country} • {base.personnel.toLocaleString()} personnel
              </div>
              {isSelected && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ color: '#555', fontSize: 9, letterSpacing: 1, marginBottom: 4 }}>KEY ASSETS</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {base.key_assets.map((a) => <span key={a} style={{ background: color + '15', color, padding: '2px 6px', borderRadius: 3, fontSize: 9 }}>{a}</span>)}
                  </div>
                  <div style={{ color: '#555', fontSize: 9, marginTop: 8 }}>COORDS: {base.lat.toFixed(2)}°N, {base.lng.toFixed(2)}°E</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
