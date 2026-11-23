'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import NavalTaskForce from '@/components/NavalTaskForce';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_TASK_FORCES = [
  {
    name: 'US Carrier Strike Group 11',
    flag_country: 'USA',
    mission: 'Power projection and sea control in the Western Pacific AOR',
    ships: [
      { name: 'USS Nimitz', hull_number: 'CVN-68', class: 'Nimitz-class', type: 'carrier' as const, status: 'flagship' as const, weapons: ['F/A-18E/F Super Hornet', 'EA-18G Growler', 'E-2D Hawkeye', 'MH-60R/S Seahawk', 'RIM-162 ESSM', 'RIM-116 RAM'] },
      { name: 'USS Port Royal', hull_number: 'CG-73', class: 'Ticonderoga-class', type: 'cruiser' as const, status: 'escort' as const, weapons: ['SM-2 Standard', 'SM-6 Extended Range', 'Tomahawk', 'RIM-162 ESSM', 'Mk 46 torpedo', 'Phalanx CIWS'] },
      { name: 'USS Bunker Hill', hull_number: 'CG-52', class: 'Ticonderoga-class', type: 'cruiser' as const, status: 'escort' as const, weapons: ['SM-2 Standard', 'SM-6', 'Tomahawk', 'Harpoon', 'Phalanx CIWS'] },
      { name: 'USS Wayne E. Meyer', hull_number: 'DDG-108', class: 'Arleigh Burke Flight IIA', type: 'destroyer' as const, status: 'escort' as const, weapons: ['SM-2', 'SM-6', 'Tomahawk', 'RIM-162 ESSM', 'Mk 54 torpedo', 'Phalanx CIWS'] },
      { name: 'USS Decatur', hull_number: 'DDG-73', class: 'Arleigh Burke Flight II', type: 'destroyer' as const, status: 'screen' as const, weapons: ['SM-2', 'Tomahawk', 'Harpoon', 'Mk 46 torpedo', 'Phalanx CIWS'] },
      { name: 'USS Sterett', hull_number: 'DDG-104', class: 'Arleigh Burke Flight IIA', type: 'destroyer' as const, status: 'screen' as const, weapons: ['SM-2', 'SM-6', 'Tomahawk', 'RIM-162 ESSM', 'Mk 54 torpedo'] },
      { name: 'USS North Carolina', hull_number: 'SSN-777', class: 'Virginia-class', type: 'submarine' as const, status: 'screen' as const, weapons: ['Mk 48 ADCAP torpedo', 'Tomahawk TLAM', 'Harpoon UGM-84', 'Mk 60 CAPTOR mine'] },
      { name: 'USS Hawaii', hull_number: 'SSN-776', class: 'Virginia-class', type: 'submarine' as const, status: 'screen' as const, weapons: ['Mk 48 ADCAP', 'Tomahawk TLAM', 'Advanced SEAL delivery'] },
      { name: 'USNS Rainier', hull_number: 'T-AOE-7', class: 'Supply-class', type: 'supply' as const, status: 'support' as const, weapons: ['Phalanx CIWS (self-defense)', 'No offensive armament'] },
    ],
  },
  {
    name: 'Chinese Carrier Group — Shandong',
    flag_country: 'CHN',
    mission: 'Maritime superiority and area denial in the South China Sea and Western Pacific',
    ships: [
      { name: 'Shandong', hull_number: 'CV-17', class: 'Type 002', type: 'carrier' as const, status: 'flagship' as const, weapons: ['J-15 Flying Shark', 'Z-18 ASW helicopter', 'Z-9 helicopter', 'HQ-10 SAM', 'Type 1130 CIWS'] },
      { name: 'Nanchang', hull_number: '101', class: 'Type 055', type: 'destroyer' as const, status: 'escort' as const, weapons: ['HQ-9B SAM', 'YJ-21 hypersonic', 'YJ-18 AShM', 'CJ-10 LACM', 'Yu-8 ASW', 'H/PJ-11 CIWS'] },
      { name: 'Lhasa', hull_number: '102', class: 'Type 055', type: 'destroyer' as const, status: 'escort' as const, weapons: ['HQ-9B SAM', 'YJ-21 hypersonic', 'YJ-18 AShM', 'CJ-10 LACM', 'H/PJ-11 CIWS'] },
      { name: 'Kunming', hull_number: '172', class: 'Type 052D', type: 'destroyer' as const, status: 'screen' as const, weapons: ['HQ-9 SAM', 'YJ-18 AShM', 'Yu-7 torpedo', 'H/PJ-12 CIWS'] },
      { name: 'Changsha', hull_number: '173', class: 'Type 052D', type: 'destroyer' as const, status: 'screen' as const, weapons: ['HQ-9 SAM', 'YJ-18 AShM', 'Type 7424 decoy'] },
      { name: 'Hefei', hull_number: '174', class: 'Type 052D', type: 'destroyer' as const, status: 'screen' as const, weapons: ['HQ-9 SAM', 'YJ-18 AShM', 'H/PJ-12 CIWS'] },
      { name: 'Guiyang', hull_number: '119', class: 'Type 052D', type: 'destroyer' as const, status: 'screen' as const, weapons: ['HQ-9 SAM', 'YJ-18 AShM'] },
      { name: 'Hull 421', hull_number: '421', class: 'Type 093A', type: 'submarine' as const, status: 'screen' as const, weapons: ['Yu-6 torpedo', 'YJ-18 AShM (VLS)', 'Mines'] },
      { name: 'Hull 422', hull_number: '422', class: 'Type 093A', type: 'submarine' as const, status: 'screen' as const, weapons: ['Yu-6 torpedo', 'YJ-18 AShM (VLS)'] },
      { name: 'Hulunhu', hull_number: '965', class: 'Type 901', type: 'supply' as const, status: 'support' as const, weapons: ['H/PJ-14 5-barrel CIWS', 'No offensive armament'] },
    ],
  },
  {
    name: 'Indian Carrier Battle Group — Vikrant',
    flag_country: 'IND',
    mission: 'Maritime dominance in the Indian Ocean Region and power projection capability',
    ships: [
      { name: 'INS Vikrant', hull_number: 'R11', class: 'Vikrant-class IAC-1', type: 'carrier' as const, status: 'flagship' as const, weapons: ['MiG-29K Fulcrum', 'Ka-31 AEW helicopter', 'MH-60R Seahawk', 'Barak 1 SAM', 'AK-630 CIWS'] },
      { name: 'INS Kolkata', hull_number: 'D63', class: 'Kolkata-class (P15A)', type: 'destroyer' as const, status: 'escort' as const, weapons: ['BrahMos AShM', 'Barak 8 LRSAM', 'Otobreda 76mm', 'AK-630 CIWS', 'RBU-6000 ASW'] },
      { name: 'INS Kochi', hull_number: 'D64', class: 'Kolkata-class (P15A)', type: 'destroyer' as const, status: 'escort' as const, weapons: ['BrahMos AShM', 'Barak 8 LRSAM', 'Otobreda 76mm', 'AK-630 CIWS', 'Torpedo tubes'] },
      { name: 'INS Shivalik', hull_number: 'F47', class: 'Shivalik-class (P17)', type: 'frigate' as const, status: 'screen' as const, weapons: ['Kh-35 Uran AShM', 'Barak 1 SAM', 'Otobreda 76mm', 'AK-630', 'Torpedo tubes'] },
      { name: 'INS Satpura', hull_number: 'F48', class: 'Shivalik-class (P17)', type: 'frigate' as const, status: 'screen' as const, weapons: ['Kh-35 Uran', 'Barak 1 SAM', 'Otobreda 76mm', 'RBU-6000'] },
      { name: 'INS Sahyadri', hull_number: 'F49', class: 'Shivalik-class (P17)', type: 'frigate' as const, status: 'screen' as const, weapons: ['Kh-35 Uran', 'Barak 1 SAM', 'AK-630 CIWS'] },
      { name: 'INS Kalvari', hull_number: 'S50', class: 'Kalvari-class (Scorpene)', type: 'submarine' as const, status: 'screen' as const, weapons: ['SM-39 Exocet AShM', 'Black Shark torpedo', 'Mines'] },
      { name: 'INS Deepak', hull_number: 'A50', class: 'Deepak-class', type: 'supply' as const, status: 'support' as const, weapons: ['AK-630 CIWS (self-defense)', 'No offensive armament'] },
    ],
  },
];

export default function TaskForcePage() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const { data: taskForces, loading, error, apiError, isDemoData } = useApiData('/api/units', FALLBACK_TASK_FORCES);
  const forces = taskForces ?? FALLBACK_TASK_FORCES;

  return (
    <div style={{ background: HUD.bg, minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#dadbdf' }}>
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <h1 style={{ color: HUD.green, fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        NAVAL TASK FORCE COMPOSER
      </h1>
      <p style={{ color: '#7d8187', textAlign: 'center', fontSize: 12, marginBottom: 32 }}>
        Pre-built carrier battle group formations with tactical deployment visualization
      </p>

      {/* Task Force Selector */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
        {forces.map((tf, i) => (
          <button
            key={i}
            onClick={() => setSelectedIdx(i)}
            style={{
              background: selectedIdx === i ? '#001a33' : '#191919',
              border: `1px solid ${selectedIdx === i ? HUD.cyan : '#212327'}`,
              color: selectedIdx === i ? HUD.cyan : '#7d8187',
              padding: '10px 20px', borderRadius: 6, fontFamily: 'monospace', fontSize: 12,
              cursor: 'pointer', letterSpacing: 1, transition: 'all 0.2s',
            }}
          >
            {tf.flag_country === 'USA' ? '🇺🇸' : tf.flag_country === 'CHN' ? '🇨🇳' : '🇮🇳'} {tf.name}
          </button>
        ))}
      </div>

      <NavalTaskForce taskForce={forces[selectedIdx]} />
    </div>
  );
}
