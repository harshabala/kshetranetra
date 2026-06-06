'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState, useMemo } from 'react';
import { formatApiError } from '@/lib/api-errors';
import AsymmetricWarfare from '@/components/AsymmetricWarfare';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_SCENARIOS = [
  {
    name: "Israel vs Hezbollah — Lebanon",
    conventional_force: { country: "Israel (IDF)", personnel: 170000, equipment: ["Merkava Mk4", "F-35I Adir", "Iron Dome", "Trophy APS", "Spike NLOS", "Hermes 900 UAV"] },
    asymmetric_force: { name: "Hezbollah", personnel: 50000, tactics: ["Tunnel networks", "Rocket saturation", "Anti-tank ambush", "Urban embed", "Cross-border raids", "Drone strikes"], weapons: ["Kornet ATGM", "Fateh-110 SRBM", "Burkan rockets", "Ababil UAV", "Almas ATGM", "SA-22 SHORAD"] },
    terrain: "Urban/tunnel/mountainous — South Lebanon",
    conflict_type: "Hybrid warfare",
    historical_example: "2006 Lebanon War: Hezbollah's Kornet ATGMs destroyed 50+ Merkava tanks. Tunnel network proved nearly impossible to neutralize from the air.",
    asymmetric_advantages: ["Extensive tunnel and bunker network", "Embedded in civilian infrastructure", "150,000+ rocket/missile arsenal", "Precision-guided munitions from Iran", "Battle-hardened cadres from Syria"],
    conventional_vulnerabilities: ["Urban warfare casualty risk", "Civilian collateral damage", "International pressure timeline", "Rocket saturation overwhelming Iron Dome", "Multi-front threat"],
    likely_outcome: "IDF can degrade but cannot fully disarm Hezbollah. Political settlement likely required."
  },
  {
    name: "USA vs Taliban — Afghanistan",
    conventional_force: { country: "United States (CENTCOM)", personnel: 100000, equipment: ["M1A2 Abrams", "Apache AH-64E", "F-16C/D", "MQ-9 Reaper", "JDAM/Hellfire", "MRAP vehicles"] },
    asymmetric_force: { name: "Taliban / Afghan Insurgency", personnel: 75000, tactics: ["IED warfare", "Ambush attacks", "Night raids", "Suicide bombing", "Shadow governance", "Pakistan sanctuary"], weapons: ["AK-47/PKM", "RPG-7", "IEDs/EFPs", "Recoilless rifles", "MANPADS (limited)", "VBIED"] },
    terrain: "Mountain/desert/rural — Afghanistan",
    conflict_type: "Counterinsurgency",
    historical_example: "20-year US campaign (2001-2021). $2.3T spent. Taliban retook Kabul in August 2021 as US withdrew.",
    asymmetric_advantages: ["Population support in rural areas", "Pakistan sanctuary for leadership", "IED lethality against patrols", "Willingness to absorb casualties", "Cultural/tribal knowledge"],
    conventional_vulnerabilities: ["Cannot hold all territory", "Political will erosion", "IED threat to patrols", "Corrupt local partners", "ROE limiting firepower"],
    likely_outcome: "Conventional force wins engagements but loses strategic war. Insurgent patience outlasts political will."
  },
  {
    name: "Russia vs Ukraine — Eastern Europe",
    conventional_force: { country: "Russia", personnel: 360000, equipment: ["T-72B3/T-90M", "Su-34/Su-35S", "Iskander-M", "S-400", "BM-30 Smerch", "Ka-52 Alligator"] },
    asymmetric_force: { name: "Ukraine Armed Forces + Territorial Defense", personnel: 700000, tactics: ["Drone warfare", "ATGM ambush", "Electronic warfare", "Partisan operations", "Western ISR integration", "Decentralized defense"], weapons: ["Javelin ATGM", "NLAW", "Bayraktar TB2", "HIMARS/GMLRS", "Stinger", "FPV kamikaze drones"] },
    terrain: "Urban/steppe/forest — Eastern Ukraine",
    conflict_type: "Hybrid warfare",
    historical_example: "2022-present: Ukraine's drones + Western ATGMs stopped Russian armored advance on Kyiv.",
    asymmetric_advantages: ["NATO intelligence support", "Western weapons pipeline", "Home territory motivation", "Innovative drone tactics", "Information warfare superiority"],
    conventional_vulnerabilities: ["Logistics overextension", "Corruption degrading readiness", "Poor NCO corps", "Vulnerability to precision strikes", "Morale issues with conscripts"],
    likely_outcome: "Protracted attrition. Neither side achieves decisive victory without major escalation."
  },
  {
    name: "India vs Maoist Insurgents — Central India",
    conventional_force: { country: "India (CRPF/Army)", personnel: 100000, equipment: ["MRAP Casspir", "Mi-17 helicopters", "UAV surveillance", "Night vision equipment", "Jammers", "APC Caiman"] },
    asymmetric_force: { name: "CPI(Maoist) / Naxalites", personnel: 8000, tactics: ["Jungle ambush", "IED/landmine warfare", "PLGA operations", "Mass mobilization", "Local intelligence", "Hit and run raids"], weapons: ["Captured AK-47/INSAS", "IEDs", "Claymore-type mines", "SLR rifles", "Homemade mortars", "Bows and arrows"] },
    terrain: "Dense jungle/tribal highlands — Chhattisgarh, Jharkhand",
    conflict_type: "Insurgency",
    historical_example: "2010 Dantewada ambush: 76 CRPF killed. Dense jungle terrain proved difficult for conventional counter-insurgency.",
    asymmetric_advantages: ["Dense jungle mastery", "Tribal population support", "Effective IEDs", "Jungle canopy negates air assets", "Knowledge of escape routes"],
    conventional_vulnerabilities: ["Heavy equipment useless in jungle", "Long supply lines", "Difficulty identifying combatants", "Intel leaks", "Morale in remote postings"],
    likely_outcome: "Gradual degradation through development + security. Complete elimination unlikely."
  },
  {
    name: "China vs Taiwan Guerrilla Resistance",
    conventional_force: { country: "China (PLA)", personnel: 400000, equipment: ["Type 99A MBT", "Type 075 LHD", "Z-20 helicopter", "Type 055", "J-20", "DF-17"] },
    asymmetric_force: { name: "Taiwan Territorial Defense", personnel: 2500000, tactics: ["Urban guerrilla", "Beach denial", "Anti-ship missiles", "Infrastructure demolition", "Cyber resistance", "Underground command"], weapons: ["Javelin ATGM", "Stinger", "Hsiung Feng AShM", "MANPADS", "Small arms", "IEDs"] },
    terrain: "Urban/coastal/mountainous — Taiwan Island",
    conflict_type: "Guerrilla",
    historical_example: "Concept based on Ukraine 2022 and Finnish Winter War. Taiwan ODC envisions making invasion prohibitively costly.",
    asymmetric_advantages: ["100-mile strait crossing required", "Dense urban terrain", "2.3M reserves", "Pre-positioned weapons", "Mountainous interior"],
    conventional_vulnerabilities: ["Amphibious assault difficulty", "Limited beach landing sites", "Strait logistics", "Urban casualty rates", "International intervention risk"],
    likely_outcome: "Urban resistance makes occupation extremely costly. Political/economic costs likely deter full invasion."
  },
  {
    name: "Saudi Arabia vs Houthi Rebels — Yemen",
    conventional_force: { country: "Saudi Arabia / UAE Coalition", personnel: 150000, equipment: ["F-15SA", "Eurofighter", "M1A2 Abrams", "AH-64 Apache", "Patriot PAC-3", "Leclerc MBT"] },
    asymmetric_force: { name: "Ansar Allah (Houthis)", personnel: 30000, tactics: ["Ballistic missile strikes", "Drone swarm attacks", "Anti-ship ops", "Mountain guerrilla", "Maritime chokepoint control", "Underground tunnels"], weapons: ["Burkan-2 SRBM", "Shahed-136", "Anti-ship missiles", "Toophan ATGM", "Katyusha", "Naval mines"] },
    terrain: "Mountain/desert/urban — Yemen",
    conflict_type: "Proxy war",
    historical_example: "2019 Abqaiq attack: Houthi/Iranian drones struck Saudi oil facilities, halving crude output.",
    asymmetric_advantages: ["Iranian weapons supply", "Mountain terrain", "Low-cost drones vs expensive interceptors", "Red Sea chokepoints", "Northern Yemen population support"],
    conventional_vulnerabilities: ["Cost asymmetry (Patriot vs drone)", "Red Sea shipping vulnerability", "Civilian casualty criticism", "Cannot hold Yemeni territory"],
    likely_outcome: "Military stalemate. Political settlement with Houthi autonomy most likely."
  },
  {
    name: "Turkey vs PKK — Southeast Turkey / Iraq",
    conventional_force: { country: "Turkey (TSK)", personnel: 200000, equipment: ["Leopard 2A4", "T-155 Firtina", "F-16C/D", "Bayraktar TB2/Akinci", "T-129 ATAK", "Kirpi MRAP"] },
    asymmetric_force: { name: "PKK / HPG", personnel: 25000, tactics: ["Mountain guerrilla", "IED/road ambush", "Urban cells", "Cross-border sanctuary", "Propaganda warfare", "Tunnel complexes"], weapons: ["DShK heavy MG", "RPG-7", "IEDs/mines", "Igla MANPAD", "Sniper rifles", "IEDs"] },
    terrain: "Mountain/forest/cave — SE Turkey, N. Iraq",
    conflict_type: "Counterinsurgency",
    historical_example: "40+ year conflict since 1984. Turkish drone warfare degraded PKK mountain bases significantly.",
    asymmetric_advantages: ["Cross-border sanctuary", "Kurdish population base", "Mountain expertise", "Decentralized cells", "International political networks"],
    conventional_vulnerabilities: ["Civilian Kurdish population sensitivity", "Cross-border diplomacy required", "Cannot eliminate Iraq sanctuary", "IED road threat", "International criticism"],
    likely_outcome: "PKK militarily degraded by drones but political roots remain. Low-intensity conflict continues."
  },
  {
    name: "Nigeria vs Boko Haram — Sahel",
    conventional_force: { country: "Nigeria + MNJTF", personnel: 120000, equipment: ["T-72 MBT", "Alpha Jet", "Mi-35 Hind", "MRAP vehicles", "JF-17 (arriving)", "CH-3 UAV"] },
    asymmetric_force: { name: "Boko Haram / ISWAP", personnel: 15000, tactics: ["Mass town raids", "Kidnapping", "VBIED attacks", "Lake Chad sanctuary", "Religious recruitment", "Seasonal offensives"], weapons: ["AK-47/PKM", "RPG-7", "Technicals with DShK", "IEDs/VBIED", "Captured vehicles", "Looted small arms"] },
    terrain: "Sahel/semi-arid/forest — NE Nigeria, Lake Chad",
    conflict_type: "Counterinsurgency",
    historical_example: "2014 Chibok kidnapping of 276 girls. Nigerian Army repeatedly declared Boko Haram defeated but insurgency persisted.",
    asymmetric_advantages: ["Ungoverned spaces", "Lake Chad sanctuary", "Weak state infrastructure", "Cross-border movement", "Religious ideology recruitment"],
    conventional_vulnerabilities: ["Corruption and poor logistics", "Equipment maintenance", "Civilian displacement", "Multi-national coordination", "Soldier morale"],
    likely_outcome: "Reduced intensity but not eliminated. Long-term requires economic development."
  },
];

const CONFLICT_TYPES = ['All', 'Insurgency', 'Hybrid warfare', 'Proxy war', 'Guerrilla', 'Counterinsurgency'];

export default function AsymmetricPage() {
  const [filterType, setFilterType] = useState('All');
  const { data: scenarios, loading, error, apiError, isDemoData } = useApiData('/api/asymmetric', FALLBACK_SCENARIOS);
  const allScenarios = scenarios ?? FALLBACK_SCENARIOS;

  const filtered = useMemo(() => {
    if (filterType === 'All') return allScenarios;
    return allScenarios.filter((s) => s.conflict_type.toLowerCase() === filterType.toLowerCase());
  }, [filterType, allScenarios]);

  return (
    <div style={{ background: HUD.bg, minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      {loading && <div className="text-hud-green animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hud-red font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <h1 style={{ color: HUD.green, fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        ASYMMETRIC WARFARE ANALYSIS
      </h1>
      <p style={{ color: '#888', textAlign: 'center', fontSize: 12, maxWidth: 700, margin: '0 auto 24px', lineHeight: 1.6 }}>
        Asymmetric warfare involves conflicts where opposing forces differ significantly in military power and employ
        different strategies and tactics. The weaker force exploits unconventional methods — guerrilla tactics, terrorism,
        IEDs, cyber attacks, and information warfare — to offset the adversary&apos;s conventional superiority. Understanding
        these dynamics is critical for modern strategic planning.
      </p>

      {/* Filters */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 32, flexWrap: 'wrap' }}>
        {CONFLICT_TYPES.map((ct) => (
          <button
            key={ct}
            onClick={() => setFilterType(ct)}
            style={{
              background: filterType === ct ? `${HUD.green}22` : '#111',
              color: filterType === ct ? HUD.green : '#888',
              border: `1px solid ${filterType === ct ? `${HUD.green}55` : '#333'}`,
              borderRadius: 4, padding: '6px 16px', fontSize: 11, fontFamily: 'monospace',
              cursor: 'pointer', letterSpacing: 1, textTransform: 'uppercase',
            }}
          >
            {ct}
          </button>
        ))}
      </div>

      <AsymmetricWarfare scenarios={filtered} />
    </div>
  );
}
