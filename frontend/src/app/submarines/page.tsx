'use client';

import React, { useMemo } from 'react';
import SubmarineTracker from '@/components/SubmarineTracker';

const SUBMARINES = [
  { name: "USS Virginia", hull_number: "SSN-774", country: "USA", class: "Virginia Block I", type: "SSN" as const, displacement_tons: 7900, max_depth_m: 490, speed_kts_submerged: 34, weapons: ["Mk 48 ADCAP", "Tomahawk", "Harpoon"], reactor: "S9G PWR", status: "on_patrol" as const, home_port: "Groton, CT" },
  { name: "USS Ohio", hull_number: "SSBN-726", country: "USA", class: "Ohio-class", type: "SSBN" as const, displacement_tons: 18750, max_depth_m: 300, speed_kts_submerged: 25, weapons: ["Trident II D5 x24", "Mk 48 ADCAP"], reactor: "S8G PWR", status: "on_patrol" as const, home_port: "Bangor, WA" },
  { name: "USS Michigan", hull_number: "SSGN-727", country: "USA", class: "Ohio (SSGN)", type: "SSGN" as const, displacement_tons: 18750, max_depth_m: 300, speed_kts_submerged: 25, weapons: ["Tomahawk x154", "Mk 48 ADCAP", "SEAL delivery"], reactor: "S8G PWR", status: "in_port" as const, home_port: "Bangor, WA" },
  { name: "USS Columbia", hull_number: "SSBN-826", country: "USA", class: "Columbia-class", type: "SSBN" as const, displacement_tons: 20810, max_depth_m: 300, speed_kts_submerged: 25, weapons: ["Trident II D5LE x16"], reactor: "S1B PWR", status: "refit" as const, home_port: "Groton, CT" },
  { name: "K-329 Belgorod", hull_number: "K-329", country: "RUS", class: "Oscar II (mod)", type: "SSGN" as const, displacement_tons: 30000, max_depth_m: 500, speed_kts_submerged: 32, weapons: ["Poseidon torpedo x6", "Kalibr", "P-800 Oniks"], reactor: "2x OK-650V", status: "on_patrol" as const, home_port: "Severodvinsk" },
  { name: "Kazan", hull_number: "K-561", country: "RUS", class: "Yasen-M", type: "SSN" as const, displacement_tons: 13800, max_depth_m: 520, speed_kts_submerged: 35, weapons: ["Kalibr", "Oniks", "Zircon hypersonic", "UGST torpedo"], reactor: "KTP-6 PWR", status: "on_patrol" as const, home_port: "Gadzhiyevo" },
  { name: "Knyaz Vladimir", hull_number: "K-549", country: "RUS", class: "Borei-A", type: "SSBN" as const, displacement_tons: 24000, max_depth_m: 450, speed_kts_submerged: 30, weapons: ["Bulava SLBM x16", "Torpedoes"], reactor: "OK-650V", status: "on_patrol" as const, home_port: "Gadzhiyevo" },
  { name: "Rostov-on-Don", hull_number: "B-237", country: "RUS", class: "Kilo 636.3", type: "SSK" as const, displacement_tons: 3950, max_depth_m: 300, speed_kts_submerged: 20, weapons: ["Kalibr", "Torpedoes", "Mines"], reactor: null, status: "refit" as const, home_port: "Sevastopol" },
  { name: "Type 094A Jin", hull_number: "420", country: "CHN", class: "Type 094A", type: "SSBN" as const, displacement_tons: 11000, max_depth_m: 300, speed_kts_submerged: 26, weapons: ["JL-2 SLBM x12", "Yu-6 torpedo"], reactor: "PWR", status: "on_patrol" as const, home_port: "Yulin, Hainan" },
  { name: "Type 095", hull_number: "SSN-09", country: "CHN", class: "Type 095", type: "SSN" as const, displacement_tons: 7000, max_depth_m: 400, speed_kts_submerged: 33, weapons: ["YJ-18", "Yu-8", "CJ-10"], reactor: "PWR", status: "training" as const, home_port: "Yulin, Hainan" },
  { name: "Type 039A Yuan", hull_number: "SSK-330", country: "CHN", class: "Type 039A/B", type: "SSK" as const, displacement_tons: 3600, max_depth_m: 300, speed_kts_submerged: 22, weapons: ["YJ-82", "Yu-4 torpedo", "Mines"], reactor: null, status: "on_patrol" as const, home_port: "Qingdao" },
  { name: "INS Arihant", hull_number: "S73", country: "IND", class: "Arihant-class", type: "SSBN" as const, displacement_tons: 6000, max_depth_m: 300, speed_kts_submerged: 24, weapons: ["K-15 SLBM x12 / K-4 x4", "Torpedoes"], reactor: "83MW PWR", status: "on_patrol" as const, home_port: "Visakhapatnam" },
  { name: "INS Chakra", hull_number: "S71", country: "IND", class: "Akula-II", type: "SSN" as const, displacement_tons: 12000, max_depth_m: 520, speed_kts_submerged: 35, weapons: ["Klub-S", "RPK-2 Viyuga", "Torpedoes"], reactor: "OK-650B", status: "training" as const, home_port: "Visakhapatnam" },
  { name: "INS Kalvari", hull_number: "S50", country: "IND", class: "Scorpene", type: "SSK" as const, displacement_tons: 1775, max_depth_m: 350, speed_kts_submerged: 20, weapons: ["SM-39 Exocet", "Black Shark torpedo"], reactor: null, status: "on_patrol" as const, home_port: "Mumbai" },
  { name: "HMS Astute", hull_number: "S119", country: "GBR", class: "Astute-class", type: "SSN" as const, displacement_tons: 7400, max_depth_m: 300, speed_kts_submerged: 30, weapons: ["Tomahawk", "Spearfish", "Harpoon"], reactor: "RR PWR2", status: "on_patrol" as const, home_port: "HMNB Clyde" },
  { name: "HMS Vanguard", hull_number: "S28", country: "GBR", class: "Vanguard-class", type: "SSBN" as const, displacement_tons: 15900, max_depth_m: 300, speed_kts_submerged: 25, weapons: ["Trident II D5 x16", "Spearfish"], reactor: "RR PWR2", status: "on_patrol" as const, home_port: "HMNB Clyde" },
  { name: "Le Triomphant", hull_number: "S616", country: "FRA", class: "Triomphant-class", type: "SSBN" as const, displacement_tons: 14335, max_depth_m: 400, speed_kts_submerged: 25, weapons: ["M51 SLBM x16", "SM-39 Exocet", "Torpedo"], reactor: "K15 PWR", status: "on_patrol" as const, home_port: "Ile Longue" },
  { name: "Suffren", hull_number: "Q284", country: "FRA", class: "Barracuda", type: "SSN" as const, displacement_tons: 5300, max_depth_m: 350, speed_kts_submerged: 25, weapons: ["SCALP Naval", "SM-39 Exocet", "F21 torpedo"], reactor: "K15 PWR", status: "on_patrol" as const, home_port: "Toulon" },
  { name: "JS Taigei", hull_number: "SS-513", country: "JPN", class: "Taigei-class", type: "SSK" as const, displacement_tons: 3000, max_depth_m: 350, speed_kts_submerged: 20, weapons: ["Type 89 torpedo", "Harpoon", "Mines"], reactor: null, status: "in_port" as const, home_port: "Kure" },
  { name: "Dosan Ahn Changho", hull_number: "SS-083", country: "KOR", class: "KSS-III", type: "SSK" as const, displacement_tons: 3700, max_depth_m: 400, speed_kts_submerged: 20, weapons: ["Hyunmoo SLBM x6", "Tiger Shark torpedo", "Harpoon"], reactor: null, status: "on_patrol" as const, home_port: "Jinhae" },
  { name: "HMAS Collins", hull_number: "SSG-73", country: "AUS", class: "Collins-class", type: "SSK" as const, displacement_tons: 3407, max_depth_m: 300, speed_kts_submerged: 21, weapons: ["Mk 48 ADCAP", "Harpoon", "Mines"], reactor: null, status: "in_port" as const, home_port: "HMAS Stirling" },
  { name: "INS Dolphin-II", hull_number: "Dolphin-II", country: "ISR", class: "Dolphin 2 AIP", type: "SSK" as const, displacement_tons: 2400, max_depth_m: 350, speed_kts_submerged: 20, weapons: ["Sub-Harpoon", "DM2A4 torpedo", "Popeye SLCM"], reactor: null, status: "on_patrol" as const, home_port: "Haifa" },
  { name: "PNS Hangor", hull_number: "S-131", country: "PAK", class: "Hangor (Type 039B)", type: "SSK" as const, displacement_tons: 2800, max_depth_m: 300, speed_kts_submerged: 22, weapons: ["Babur-3 SLCM", "Yu-4 torpedo", "Mines"], reactor: null, status: "training" as const, home_port: "Karachi" },
];

export default function SubmarinesPage() {
  const nuclearPowered = useMemo(() => SUBMARINES.filter((s) => s.reactor !== null).length, []);
  const ssbnCount = useMemo(() => SUBMARINES.filter((s) => s.type === 'SSBN').length, []);
  const deepest = useMemo(() => SUBMARINES.reduce((d, s) => s.max_depth_m > d.max_depth_m ? s : d, SUBMARINES[0]), []);

  return (
    <div style={{ background: '#000d1a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#00e5ff', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        SUBMARINE FORCE TRACKER
      </h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 32 }}>Global submarine fleet monitoring and capabilities analysis</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 32 }}>
        {[
          { label: 'TOTAL SUBS', value: SUBMARINES.length, color: '#00e5ff' },
          { label: 'NUCLEAR POWERED', value: nuclearPowered, color: '#ff0040' },
          { label: 'SSBNs', value: ssbnCount, color: '#ffbf00' },
          { label: 'DEEPEST DIVING', value: `${deepest.name} (${deepest.max_depth_m}m)`, color: '#00ff41' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#001a33', border: '1px solid #00e5ff15', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: typeof s.value === 'number' ? 24 : 13, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <SubmarineTracker submarines={SUBMARINES} />
    </div>
  );
}
