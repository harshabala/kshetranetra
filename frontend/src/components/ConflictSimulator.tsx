'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

interface ConflictPreset {
  name: string;
  terrain: string;
  forces_a: { name: string; personnel: number; equipment: string[] };
  forces_b: { name: string; personnel: number; equipment: string[] };
  weather: string;
  duration_estimate: string;
}

type EventType = 'STRIKE' | 'MANEUVER' | 'INTEL' | 'LOGISTICS' | 'DIPLOMATIC';

interface SimEvent {
  turn: number;
  type: EventType;
  description: string;
  casualties_a: number;
  casualties_b: number;
}

const EVENT_TYPES: { type: EventType; weight: number; color: string }[] = [
  { type: 'STRIKE', weight: 0.30, color: '#ff0040' },
  { type: 'MANEUVER', weight: 0.25, color: '#ffbf00' },
  { type: 'INTEL', weight: 0.15, color: '#00e5ff' },
  { type: 'LOGISTICS', weight: 0.15, color: '#00ff41' },
  { type: 'DIPLOMATIC', weight: 0.15, color: '#aa66ff' },
];

const CONFLICTS: ConflictPreset[] = [
  {
    name: 'India-Pakistan Kashmir',
    terrain: 'Mountain / Alpine',
    forces_a: { name: 'India', personnel: 250000, equipment: ['T-90S MBT', 'BMP-2 IFV', 'Bofors FH-77B', 'Su-30MKI', 'Apache AH-64E'] },
    forces_b: { name: 'Pakistan', personnel: 180000, equipment: ['Al-Khalid MBT', 'M113 APC', 'SH-15 Howitzer', 'JF-17', 'AH-1Z Viper'] },
    weather: 'Cold, high altitude, limited visibility',
    duration_estimate: '14-30 days',
  },
  {
    name: 'China-Taiwan',
    terrain: 'Amphibious / Urban / Coastal',
    forces_a: { name: 'China (PLA)', personnel: 400000, equipment: ['Type 99A MBT', 'Type 075 LHD', 'J-20', 'DF-17 Hypersonic', 'H-6K Bomber'] },
    forces_b: { name: 'Taiwan (ROC)', personnel: 170000, equipment: ['M60A3 MBT', 'F-16V', 'Hsiung Feng III', 'Patriot PAC-3', 'Coastal Defense Missiles'] },
    weather: 'Monsoon risk, Taiwan Strait currents',
    duration_estimate: '7-21 days',
  },
  {
    name: 'Russia-NATO Baltic',
    terrain: 'Urban / Forest / Flat',
    forces_a: { name: 'Russia', personnel: 300000, equipment: ['T-14 Armata', 'Su-57', 'Iskander-M', 'S-400', 'Kalibr Cruise Missiles'] },
    forces_b: { name: 'NATO', personnel: 280000, equipment: ['M1A2 Abrams', 'Leopard 2A7', 'F-35A', 'THAAD', 'Tomahawk'] },
    weather: 'Cold, potential winter operations',
    duration_estimate: '21-60 days',
  },
  {
    name: 'Iran-Israel',
    terrain: 'Desert / Urban / Mountainous',
    forces_a: { name: 'Iran', personnel: 610000, equipment: ['Karrar MBT', 'Fattah Hypersonic', 'Shahed-136 Drone', 'S-300PMU2', 'Sejjil MRBM'] },
    forces_b: { name: 'Israel', personnel: 170000, equipment: ['Merkava Mk4', 'F-35I Adir', 'Iron Dome', 'Arrow-3', 'Jericho III'] },
    weather: 'Hot, arid, clear skies',
    duration_estimate: '7-14 days',
  },
  {
    name: 'North-South Korea',
    terrain: 'Mountain / Urban / DMZ Fortified',
    forces_a: { name: 'North Korea', personnel: 1200000, equipment: ['Chonma-ho MBT', 'Koksan 170mm SPG', 'KN-23 SRBM', 'Hwasong-17 ICBM', 'MiG-29'] },
    forces_b: { name: 'South Korea + US Forces', personnel: 600000, equipment: ['K2 Black Panther', 'K9 Thunder', 'F-35A', 'THAAD', 'Patriot PAC-3'] },
    weather: 'Variable, peninsula effects',
    duration_estimate: '30-90 days',
  },
];

const EVENT_DESCRIPTIONS: Record<EventType, string[]> = {
  STRIKE: [
    'Precision airstrike on command center',
    'Artillery barrage targets forward positions',
    'Cruise missile hits logistics hub',
    'Drone swarm strike on armor column',
    'Naval gunfire support on coastal defenses',
  ],
  MANEUVER: [
    'Armored brigade flanking maneuver succeeds',
    'Infantry division secures key terrain',
    'Amphibious landing force establishes beachhead',
    'Helicopter-borne assault on enemy rear',
    'Mechanized advance breaches defensive line',
  ],
  INTEL: [
    'SIGINT intercepts reveal enemy disposition',
    'Satellite imagery shows troop buildup',
    'SOF team provides real-time BDA',
    'Cyber operation compromises C2 network',
    'HUMINT source confirms HVT location',
  ],
  LOGISTICS: [
    'Supply convoy reaches forward operating base',
    'Fuel depot destroyed — resupply delayed',
    'Medical evacuation corridor established',
    'Ammunition resupply critical — rationing ordered',
    'Air bridge established for rapid reinforcement',
  ],
  DIPLOMATIC: [
    'UN Security Council emergency session called',
    'Ceasefire proposal rejected by belligerents',
    'Third-party mediator enters negotiations',
    'Allied nation threatens intervention',
    'International sanctions pressure mounting',
  ],
};

function pickEventType(): EventType {
  const r = Math.random();
  let cum = 0;
  for (const et of EVENT_TYPES) {
    cum += et.weight;
    if (r <= cum) return et.type;
  }
  return 'STRIKE';
}

export default function ConflictSimulator() {
  const [selectedConflict, setSelectedConflict] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [casualtiesA, setCasualtiesA] = useState(0);
  const [casualtiesB, setCasualtiesB] = useState(0);
  const [outcome, setOutcome] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const turnRef = useRef(0);

  const conflict = CONFLICTS[selectedConflict];

  const reset = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setRunning(false);
    setEvents([]);
    setCasualtiesA(0);
    setCasualtiesB(0);
    setOutcome(null);
    turnRef.current = 0;
  }, []);

  const runSimulation = () => {
    reset();
    setRunning(true);
    let cA = 0;
    let cB = 0;
    let turn = 0;

    intervalRef.current = setInterval(() => {
      turn++;
      const evType = pickEventType();
      const descs = EVENT_DESCRIPTIONS[evType];
      const desc = descs[Math.floor(Math.random() * descs.length)];
      const casA = Math.floor(Math.random() * 800) + 50;
      const casB = Math.floor(Math.random() * 800) + 50;
      cA += casA;
      cB += casB;

      const newEvent: SimEvent = { turn, type: evType, description: desc, casualties_a: casA, casualties_b: casB };

      setEvents((prev) => [...prev, newEvent]);
      setCasualtiesA(cA);
      setCasualtiesB(cB);

      if (turn >= 10) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        const remainA = conflict.forces_a.personnel - cA;
        const remainB = conflict.forces_b.personnel - cB;
        const ratioA = remainA / conflict.forces_a.personnel;
        const ratioB = remainB / conflict.forces_b.personnel;

        let result: string;
        if (ratioA - ratioB > 0.1) result = `${conflict.forces_a.name} VICTORY`;
        else if (ratioB - ratioA > 0.1) result = `${conflict.forces_b.name} VICTORY`;
        else result = 'STALEMATE';

        setOutcome(result);
        setRunning(false);
      }
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const getEventColor = (type: EventType) => EVENT_TYPES.find((e) => e.type === type)?.color || '#7d8187';

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Conflict Selector */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ color: '#00ff41', fontSize: 11, letterSpacing: 2, display: 'block', marginBottom: 8 }}>SELECT CONFLICT SCENARIO</label>
        <select
          aria-label="Select conflict scenario"
          value={selectedConflict}
          onChange={(e) => { setSelectedConflict(Number(e.target.value)); reset(); }}
          style={{
            background: '#191919', color: '#00ff41', border: '1px solid #00ff4155', borderRadius: 4,
            padding: '8px 12px', fontFamily: 'monospace', fontSize: 13, width: '100%', cursor: 'pointer',
          }}
        >
          {CONFLICTS.map((c, i) => (
            <option key={i} value={i}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* Conflict Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <div style={{ background: '#191919', border: '1px solid #00e5ff22', borderRadius: 6, padding: 14 }}>
          <div style={{ color: '#00e5ff', fontSize: 11, letterSpacing: 2, marginBottom: 8 }}>SIDE A — {conflict.forces_a.name.toUpperCase()}</div>
          <div style={{ color: '#7d8187', fontSize: 12, marginBottom: 4 }}>Personnel: <span style={{ color: '#dadbdf' }}>{conflict.forces_a.personnel.toLocaleString()}</span></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
            {conflict.forces_a.equipment.map((eq) => (
              <span key={eq} style={{ background: '#00e5ff11', color: '#00e5ff', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{eq}</span>
            ))}
          </div>
        </div>
        <div style={{ background: '#191919', border: '1px solid #ff004022', borderRadius: 6, padding: 14 }}>
          <div style={{ color: '#ff0040', fontSize: 11, letterSpacing: 2, marginBottom: 8 }}>SIDE B — {conflict.forces_b.name.toUpperCase()}</div>
          <div style={{ color: '#7d8187', fontSize: 12, marginBottom: 4 }}>Personnel: <span style={{ color: '#dadbdf' }}>{conflict.forces_b.personnel.toLocaleString()}</span></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
            {conflict.forces_b.equipment.map((eq) => (
              <span key={eq} style={{ background: '#ff004011', color: '#ff0040', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{eq}</span>
            ))}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
        <span style={{ color: '#7d8187', fontSize: 11 }}>TERRAIN: <span style={{ color: '#ffbf00' }}>{conflict.terrain}</span></span>
        <span style={{ color: '#7d8187', fontSize: 11 }}>WEATHER: <span style={{ color: '#ffbf00' }}>{conflict.weather}</span></span>
        <span style={{ color: '#7d8187', fontSize: 11 }}>EST. DURATION: <span style={{ color: '#ffbf00' }}>{conflict.duration_estimate}</span></span>
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <button
          onClick={runSimulation}
          disabled={running}
          style={{
            background: running ? '#212327' : '#00ff41',
            color: running ? '#666' : '#0a0a0a',
            border: 'none', borderRadius: 4, padding: '10px 24px',
            fontFamily: 'monospace', fontSize: 13, fontWeight: 'bold',
            cursor: running ? 'not-allowed' : 'pointer', letterSpacing: 2,
          }}
        >
          {running ? 'SIMULATING...' : '▶ RUN SIMULATION'}
        </button>
        <button
          onClick={reset}
          style={{
            background: 'transparent', color: '#ff0040',
            border: '1px solid #ff0040', borderRadius: 4, padding: '10px 24px',
            fontFamily: 'monospace', fontSize: 13, fontWeight: 'bold', cursor: 'pointer', letterSpacing: 2,
          }}
        >
          ↺ RESET
        </button>
      </div>

      {/* Casualty Counter */}
      {events.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          <div style={{ background: '#191919', borderRadius: 6, padding: 14, textAlign: 'center' }}>
            <div style={{ color: '#00e5ff', fontSize: 11, letterSpacing: 2 }}>{conflict.forces_a.name} CASUALTIES</div>
            <div style={{ color: '#ff0040', fontSize: 28, fontWeight: 'bold', marginTop: 4 }}>{casualtiesA.toLocaleString()}</div>
          </div>
          <div style={{ background: '#191919', borderRadius: 6, padding: 14, textAlign: 'center' }}>
            <div style={{ color: '#ff0040', fontSize: 11, letterSpacing: 2 }}>{conflict.forces_b.name} CASUALTIES</div>
            <div style={{ color: '#ff0040', fontSize: 28, fontWeight: 'bold', marginTop: 4 }}>{casualtiesB.toLocaleString()}</div>
          </div>
        </div>
      )}

      {/* Events */}
      <div style={{ maxHeight: 400, overflowY: 'auto' }}>
        {events.map((ev) => (
          <div key={ev.turn} style={{
            display: 'flex', alignItems: 'flex-start', gap: 12,
            padding: '10px 0', borderBottom: '1px solid #ffffff08',
            animation: 'fadeIn 0.3s ease',
          }}>
            <div style={{
              background: getEventColor(ev.type) + '22',
              color: getEventColor(ev.type),
              padding: '2px 6px', borderRadius: 3, fontSize: 11, fontWeight: 'bold',
              minWidth: 24, textAlign: 'center',
            }}>T{ev.turn}</div>
            <span style={{
              background: getEventColor(ev.type) + '22',
              color: getEventColor(ev.type),
              padding: '2px 8px', borderRadius: 3, fontSize: 11, fontWeight: 'bold', minWidth: 80,
            }}>{ev.type}</span>
            <span style={{ color: '#dadbdf', fontSize: 12, flex: 1 }}>{ev.description}</span>
            <span style={{ color: '#7d8187', fontSize: 11 }}>
              CASUALTIES A:{ev.casualties_a} B:{ev.casualties_b}
            </span>
          </div>
        ))}
      </div>

      {/* Outcome */}
      {outcome && (
        <div style={{
          marginTop: 20, padding: 20, borderRadius: 8, textAlign: 'center',
          background: outcome.includes('STALEMATE') ? '#ffbf0022' : '#00ff4122',
          border: `2px solid ${outcome.includes('STALEMATE') ? '#ffbf00' : '#00ff41'}`,
        }}>
          <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2, marginBottom: 8 }}>SIMULATION RESULT</div>
          <div style={{
            color: outcome.includes('STALEMATE') ? '#ffbf00' : '#00ff41',
            fontSize: 24, fontWeight: 'bold', letterSpacing: 4,
          }}>{outcome}</div>
        </div>
      )}
    </div>
  );
}
