'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import MissileTracker from '@/components/MissileTracker';

const MISSILES = [
  { name: "Minuteman III", country: "USA", type: "ICBM" as const, range_km: 13000, payload_kg: 1150, guidance: "Inertial + Astro-inertial", speed: "Mach 23", nuclear_capable: true, status: "deployed" as const, description: "Primary US ICBM since 1970. Carries up to 3 W78/W87 MIRVs." },
  { name: "Trident II D5", country: "USA", type: "SLBM" as const, range_km: 12000, payload_kg: 2800, guidance: "Inertial + Stellar + GPS", speed: "Mach 24", nuclear_capable: true, status: "deployed" as const, description: "Most reliable SLBM. On Ohio-class SSBNs. Up to 14 warheads." },
  { name: "Tomahawk Block V", country: "USA", type: "cruise" as const, range_km: 1600, payload_kg: 450, guidance: "TERCOM + DSMAC + GPS", speed: "Mach 0.75", nuclear_capable: false, status: "deployed" as const, description: "Workhorse cruise missile. Over 2,000 fired in combat since 1991." },
  { name: "AGM-158 JASSM-ER", country: "USA", type: "cruise" as const, range_km: 1000, payload_kg: 450, guidance: "GPS/INS + IR seeker", speed: "Mach 0.8", nuclear_capable: false, status: "deployed" as const, description: "Air-launched stealthy cruise missile for stand-off strike." },
  { name: "LRASM", country: "USA", type: "cruise" as const, range_km: 930, payload_kg: 450, guidance: "GPS/INS + Passive RF + IR", speed: "Mach 0.8", nuclear_capable: false, status: "deployed" as const, description: "Semi-autonomous anti-ship missile with AI target discrimination." },
  { name: "ARRW (AGM-183A)", country: "USA", type: "hypersonic" as const, range_km: 1600, payload_kg: 230, guidance: "INS + GPS", speed: "Mach 20", nuclear_capable: false, status: "testing" as const, description: "Air-launched boost-glide hypersonic weapon." },
  { name: "Dark Eagle (LRHW)", country: "USA", type: "hypersonic" as const, range_km: 2775, payload_kg: 500, guidance: "INS + terminal", speed: "Mach 17", nuclear_capable: false, status: "development" as const, description: "Ground-launched boost-glide for US Army." },
  { name: "RS-28 Sarmat", country: "RUS", type: "ICBM" as const, range_km: 18000, payload_kg: 10000, guidance: "Inertial + GLONASS", speed: "Mach 20.7", nuclear_capable: true, status: "deployed" as const, description: "World's heaviest ICBM. 10-15 MIRVs or Avangard HGVs." },
  { name: "Topol-M", country: "RUS", type: "ICBM" as const, range_km: 11000, payload_kg: 1200, guidance: "Inertial + GLONASS", speed: "Mach 21", nuclear_capable: true, status: "deployed" as const, description: "Road-mobile ICBM with decoys." },
  { name: "Yars (RS-24)", country: "RUS", type: "ICBM" as const, range_km: 12000, payload_kg: 1200, guidance: "Inertial + GLONASS", speed: "Mach 20", nuclear_capable: true, status: "deployed" as const, description: "MIRVed successor to Topol-M. 150+ deployed." },
  { name: "Iskander-M", country: "RUS", type: "SRBM" as const, range_km: 500, payload_kg: 700, guidance: "Inertial + DSMAC + GLONASS", speed: "Mach 6.7", nuclear_capable: true, status: "deployed" as const, description: "Quasi-ballistic tactical missile. Used extensively in Ukraine." },
  { name: "Kalibr 3M-14", country: "RUS", type: "cruise" as const, range_km: 2500, payload_kg: 450, guidance: "TERCOM + DSMAC + GLONASS", speed: "Mach 0.8", nuclear_capable: true, status: "deployed" as const, description: "Russian Tomahawk equivalent. Terminal supersonic sprint." },
  { name: "Kh-101", country: "RUS", type: "cruise" as const, range_km: 4500, payload_kg: 400, guidance: "TERCOM + DSMAC + GLONASS", speed: "Mach 0.77", nuclear_capable: false, status: "deployed" as const, description: "Stealthy air-launched cruise missile for strategic bombers." },
  { name: "3M22 Zircon", country: "RUS", type: "hypersonic" as const, range_km: 1000, payload_kg: 400, guidance: "Inertial + Active radar", speed: "Mach 9", nuclear_capable: true, status: "deployed" as const, description: "Scramjet-powered hypersonic anti-ship missile." },
  { name: "Kh-47M2 Kinzhal", country: "RUS", type: "hypersonic" as const, range_km: 2000, payload_kg: 500, guidance: "Inertial + radar", speed: "Mach 10", nuclear_capable: true, status: "deployed" as const, description: "Air-launched from MiG-31K. First hypersonic used in combat." },
  { name: "Avangard", country: "RUS", type: "hypersonic" as const, range_km: 6000, payload_kg: 2000, guidance: "Inertial + terminal", speed: "Mach 27", nuclear_capable: true, status: "deployed" as const, description: "HGV on ICBM booster. Mach 20+ with unpredictable maneuvers." },
  { name: "DF-41", country: "CHN", type: "ICBM" as const, range_km: 15000, payload_kg: 2500, guidance: "Inertial + BeiDou", speed: "Mach 25", nuclear_capable: true, status: "deployed" as const, description: "China's most advanced ICBM. Road-mobile with 10 MIRVs." },
  { name: "DF-26", country: "CHN", type: "IRBM" as const, range_km: 4000, payload_kg: 1200, guidance: "Inertial + BeiDou + radar", speed: "Mach 18", nuclear_capable: true, status: "deployed" as const, description: "'Guam Killer' with anti-ship variant." },
  { name: "DF-21D", country: "CHN", type: "MRBM" as const, range_km: 1800, payload_kg: 600, guidance: "Inertial + OTH radar + MaRV", speed: "Mach 10", nuclear_capable: false, status: "deployed" as const, description: "World's first anti-ship ballistic missile. 'Carrier Killer'." },
  { name: "DF-17", country: "CHN", type: "hypersonic" as const, range_km: 2500, payload_kg: 500, guidance: "Inertial + terminal", speed: "Mach 10", nuclear_capable: false, status: "deployed" as const, description: "First operational HGV. Boost-glide trajectory." },
  { name: "YJ-21", country: "CHN", type: "hypersonic" as const, range_km: 1500, payload_kg: 500, guidance: "Active radar + IR", speed: "Mach 10", nuclear_capable: false, status: "deployed" as const, description: "Ship-launched hypersonic anti-ship missile on Type 055." },
  { name: "CJ-10", country: "CHN", type: "cruise" as const, range_km: 2200, payload_kg: 500, guidance: "TERCOM + DSMAC + BeiDou", speed: "Mach 0.75", nuclear_capable: true, status: "deployed" as const, description: "Chinese LACM backbone. Multi-platform." },
  { name: "DF-5B", country: "CHN", type: "ICBM" as const, range_km: 13000, payload_kg: 3200, guidance: "Inertial + BeiDou", speed: "Mach 22", nuclear_capable: true, status: "deployed" as const, description: "Heavy silo-based ICBM with 10 MIRVs." },
  { name: "Agni-V", country: "IND", type: "ICBM" as const, range_km: 5500, payload_kg: 1500, guidance: "Ring Laser Gyro INS", speed: "Mach 24", nuclear_capable: true, status: "deployed" as const, description: "India's first ICBM-class. MIRVed variant tested 2024." },
  { name: "Agni-P", country: "IND", type: "MRBM" as const, range_km: 2000, payload_kg: 1000, guidance: "INS + NavIC + MaRV", speed: "Mach 12", nuclear_capable: true, status: "testing" as const, description: "New-gen canisterized MRBM replacing Agni-I/II." },
  { name: "BrahMos", country: "IND", type: "cruise" as const, range_km: 500, payload_kg: 300, guidance: "INS + Active/Passive radar", speed: "Mach 2.8", nuclear_capable: false, status: "deployed" as const, description: "World's fastest operational cruise missile." },
  { name: "BrahMos-II", country: "IND", type: "hypersonic" as const, range_km: 600, payload_kg: 300, guidance: "INS + scramjet + seeker", speed: "Mach 7", nuclear_capable: false, status: "development" as const, description: "Hypersonic scramjet evolution under development." },
  { name: "Nirbhay", country: "IND", type: "cruise" as const, range_km: 1500, payload_kg: 300, guidance: "TERCOM + INS + NavIC", speed: "Mach 0.7", nuclear_capable: true, status: "testing" as const, description: "India's subsonic LACM. Tomahawk-equivalent." },
  { name: "K-4 SLBM", country: "IND", type: "SLBM" as const, range_km: 3500, payload_kg: 2000, guidance: "INS + stellar", speed: "Mach 15", nuclear_capable: true, status: "testing" as const, description: "SLBM for Arihant-class SSBNs. Sea-based deterrent." },
  { name: "Pralay", country: "IND", type: "SRBM" as const, range_km: 500, payload_kg: 500, guidance: "INS + NavIC + seeker", speed: "Mach 5", nuclear_capable: false, status: "deployed" as const, description: "India's tactical quasi-ballistic missile." },
  { name: "Shaheen-III", country: "PAK", type: "MRBM" as const, range_km: 2750, payload_kg: 500, guidance: "INS + GPS", speed: "Mach 12", nuclear_capable: true, status: "deployed" as const, description: "Pakistan's longest-range, can reach Israel." },
  { name: "Babur-3", country: "PAK", type: "cruise" as const, range_km: 450, payload_kg: 300, guidance: "TERCOM + DSMAC + GPS", speed: "Mach 0.7", nuclear_capable: true, status: "deployed" as const, description: "Sub-launched cruise missile from Agosta-90B." },
  { name: "Ababeel", country: "PAK", type: "MRBM" as const, range_km: 2200, payload_kg: 1000, guidance: "INS + MIRVed terminal", speed: "Mach 10", nuclear_capable: true, status: "testing" as const, description: "Pakistan's first MIRVed missile." },
  { name: "Nasr (Hatf-IX)", country: "PAK", type: "SRBM" as const, range_km: 70, payload_kg: 200, guidance: "INS + GPS", speed: "Mach 3.5", nuclear_capable: true, status: "deployed" as const, description: "Tactical nuclear weapon against Cold Start doctrine." },
  { name: "Fattah", country: "IRN", type: "hypersonic" as const, range_km: 1400, payload_kg: 450, guidance: "INS + terminal MaRV", speed: "Mach 15", nuclear_capable: false, status: "deployed" as const, description: "Iran's claimed hypersonic missile." },
  { name: "Sejjil", country: "IRN", type: "MRBM" as const, range_km: 2500, payload_kg: 750, guidance: "INS + GPS", speed: "Mach 12", nuclear_capable: false, status: "deployed" as const, description: "Two-stage solid-fueled MRBM reaching Israel." },
  { name: "Emad", country: "IRN", type: "MRBM" as const, range_km: 1700, payload_kg: 750, guidance: "INS + GPS + terminal", speed: "Mach 8", nuclear_capable: false, status: "deployed" as const, description: "Iran's first precision MRBM. Used in 2024 Israel attack." },
  { name: "Khorramshahr-4", country: "IRN", type: "MRBM" as const, range_km: 2000, payload_kg: 1500, guidance: "INS + terminal", speed: "Mach 10", nuclear_capable: false, status: "deployed" as const, description: "Iran's heaviest warhead MRBM." },
  { name: "Hwasong-17", country: "PRK", type: "ICBM" as const, range_km: 15000, payload_kg: 2000, guidance: "Inertial", speed: "Mach 22", nuclear_capable: true, status: "testing" as const, description: "North Korea's largest ICBM on 11-axle TEL." },
  { name: "Hwasong-18", country: "PRK", type: "ICBM" as const, range_km: 13000, payload_kg: 1500, guidance: "Inertial", speed: "Mach 22", nuclear_capable: true, status: "testing" as const, description: "First DPRK solid-fueled ICBM. Reduces launch time." },
  { name: "KN-23", country: "PRK", type: "SRBM" as const, range_km: 600, payload_kg: 500, guidance: "Inertial + terminal", speed: "Mach 6", nuclear_capable: true, status: "deployed" as const, description: "Iskander-equivalent. Exported to Russia for Ukraine use." },
  { name: "Jericho III", country: "ISR", type: "ICBM" as const, range_km: 6500, payload_kg: 1000, guidance: "Inertial + terminal", speed: "Mach 21", nuclear_capable: true, status: "deployed" as const, description: "Israel's undeclared ICBM. Nuclear ambiguity policy." },
];

export default function MissilesPage() {
  const totalMissiles = MISSILES.length;
  const icbmCount = useMemo(() => MISSILES.filter((m) => m.type === 'ICBM').length, []);
  const hypersonicCount = useMemo(() => MISSILES.filter((m) => m.type === 'hypersonic').length, []);
  const nuclearCount = useMemo(() => MISSILES.filter((m) => m.nuclear_capable).length, []);

  return (
    <PageWrapper title="GLOBAL MISSILE INVENTORY" subtitle="STRATEGIC & TACTICAL MISSILE SYSTEMS WORLDWIDE TRACKING">
      <div className="max-w-7xl mx-auto space-y-8">

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 32 }}>
        {[
          { label: 'TOTAL TRACKED', value: totalMissiles, color: '#00ff41' },
          { label: 'ICBMs', value: icbmCount, color: '#ff0040' },
          { label: 'HYPERSONIC', value: hypersonicCount, color: '#ff6b9d' },
          { label: 'NUCLEAR CAPABLE', value: `${nuclearCount} ☢`, color: '#ffbf00' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#111', border: '1px solid #ffffff10', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <MissileTracker missiles={MISSILES} />
      </div>
    </PageWrapper>
  );
}
