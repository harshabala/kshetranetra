'use client';

import React, { useState, useEffect, useRef } from 'react';

type MissionType = 'OCA' | 'DCA' | 'SEAD' | 'CAS' | 'ISR' | 'TRANSPORT' | 'TANKER';

interface MissionBlock {
  id: string;
  callsign: string;
  aircraft: string;
  type: MissionType;
  target_area: string;
  ordnance: string;
  start_hour: number;
  end_hour: number;
  status: 'planned' | 'in_progress' | 'completed';
}

const MISSION_COLORS: Record<MissionType, string> = {
  OCA: '#ff0040', DCA: '#0088ff', SEAD: '#ffbf00', CAS: '#00ff41',
  ISR: '#00e5ff', TRANSPORT: '#888888', TANKER: '#aa66ff',
};

const MISSIONS: MissionBlock[] = [
  { id: 'PKG-01', callsign: 'VIPER 01', aircraft: '4x F-35A', type: 'OCA', target_area: 'Sector Alpha — Enemy Airbase', ordnance: 'GBU-31 JDAM x8, AIM-120D x8', start_hour: 2, end_hour: 5, status: 'completed' },
  { id: 'PKG-02', callsign: 'EAGLE 11', aircraft: '2x F-15C', type: 'DCA', target_area: 'CAP Station Bravo', ordnance: 'AIM-120C x12, AIM-9X x4', start_hour: 0, end_hour: 4, status: 'completed' },
  { id: 'PKG-03', callsign: 'WEASEL 21', aircraft: '4x F-16CJ', type: 'SEAD', target_area: 'SAM Battery Grid 4429', ordnance: 'AGM-88 HARM x8, AIM-120C x4', start_hour: 1, end_hour: 4, status: 'completed' },
  { id: 'PKG-04', callsign: 'HAWG 31', aircraft: '2x A-10C', type: 'CAS', target_area: 'TIC Grid 5517 — Friendly Troops', ordnance: 'AGM-65 Maverick x4, CBU-87 x2, GAU-8 1174rds', start_hour: 4, end_hour: 7, status: 'completed' },
  { id: 'PKG-05', callsign: 'SHADOW 41', aircraft: '1x MQ-9 Reaper', type: 'ISR', target_area: 'Route Recon — MSR Tampa', ordnance: 'MTS-B Sensor Ball, Hellfire x4', start_hour: 0, end_hour: 12, status: 'in_progress' },
  { id: 'PKG-06', callsign: 'TEXACO 51', aircraft: '1x KC-135R', type: 'TANKER', target_area: 'AR Track 301 — FL280', ordnance: 'JP-8 96,000 lbs offload', start_hour: 2, end_hour: 8, status: 'in_progress' },
  { id: 'PKG-07', callsign: 'RAPTOR 02', aircraft: '2x F-22A', type: 'OCA', target_area: 'Sweep — Sector Charlie', ordnance: 'AIM-120D x6, AIM-9X x2, GBU-39 x8', start_hour: 8, end_hour: 11, status: 'in_progress' },
  { id: 'PKG-08', callsign: 'COBRA 12', aircraft: '4x F/A-18E', type: 'DCA', target_area: 'Barrier CAP — Naval ADIZ', ordnance: 'AIM-120C x8, AIM-9X x4', start_hour: 6, end_hour: 10, status: 'in_progress' },
  { id: 'PKG-09', callsign: 'ATLAS 61', aircraft: '2x C-17A', type: 'TRANSPORT', target_area: 'FOB Delta — Priority Resupply', ordnance: 'Ammo pallets x24, MREs x200', start_hour: 10, end_hour: 14, status: 'planned' },
  { id: 'PKG-10', callsign: 'STRIKE 03', aircraft: '4x F-15E', type: 'OCA', target_area: 'Enemy C2 Node — Deep Strike', ordnance: 'GBU-28 x4, JASSM x4, AIM-120C x4', start_hour: 14, end_hour: 18, status: 'planned' },
  { id: 'PKG-11', callsign: 'REAPER 42', aircraft: '2x MQ-9', type: 'ISR', target_area: 'Pattern of Life — HVT Compound', ordnance: 'Full Motion Video, Hellfire x8', start_hour: 12, end_hour: 23, status: 'planned' },
  { id: 'PKG-12', callsign: 'FURY 22', aircraft: '4x F-16CM', type: 'SEAD', target_area: 'Mobile SAM Hunt — Sector Echo', ordnance: 'AGM-88E AARGM x8, CBU-97 x4', start_hour: 16, end_hour: 20, status: 'planned' },
];

const TIME_BLOCKS = Array.from({ length: 12 }, (_, i) => i * 2);

export default function AirOperationsBoard() {
  const [selectedMission, setSelectedMission] = useState<MissionBlock | null>(null);
  const [currentHour, setCurrentHour] = useState(8);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCurrentHour((h) => (h + 0.1) % 24);
    }, 2000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const missionsByStatus = (status: string) => MISSIONS.filter((m) => m.status === status).length;

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace', width: '100%' }}>
      {/* Summary bar */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        <span style={{ color: '#888', fontSize: 11 }}>TOTAL SORTIES: <span style={{ color: '#00ff41' }}>{MISSIONS.length}</span></span>
        {Object.entries(MISSION_COLORS).map(([type, color]) => {
          const count = MISSIONS.filter((m) => m.type === type).length;
          if (count === 0) return null;
          return <span key={type} style={{ color, fontSize: 10 }}>{type}: {count}</span>;
        })}
        <span style={{ color: '#888', fontSize: 11 }}>UTIL: <span style={{ color: '#00ff41' }}>87%</span></span>
      </div>

      {/* ATO Grid */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 900, position: 'relative' }}>
          {/* Time header */}
          <div style={{ display: 'flex', marginBottom: 4, paddingLeft: 120 }}>
            {TIME_BLOCKS.map((h) => (
              <div key={h} style={{ flex: 1, textAlign: 'center', color: '#555', fontSize: 9, letterSpacing: 1 }}>
                {String(h).padStart(2, '0')}00
              </div>
            ))}
          </div>

          {/* Current time indicator */}
          <div style={{
            position: 'absolute',
            left: `${120 + (currentHour / 24) * (900 - 120)}px`,
            top: 20, bottom: 0, width: 2,
            background: '#ff0040', zIndex: 5, opacity: 0.7,
          }}>
            <div style={{
              background: '#ff0040', color: '#fff', fontSize: 8, padding: '1px 4px',
              borderRadius: 2, position: 'absolute', top: -2, left: -14,
            }}>
              {String(Math.floor(currentHour)).padStart(2, '0')}:{String(Math.floor((currentHour % 1) * 60)).padStart(2, '0')}
            </div>
          </div>

          {/* Mission rows */}
          {MISSIONS.map((mission) => {
            const startPct = (mission.start_hour / 24) * 100;
            const widthPct = ((mission.end_hour - mission.start_hour) / 24) * 100;
            const color = MISSION_COLORS[mission.type];
            const isSelected = selectedMission?.id === mission.id;

            return (
              <div key={mission.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ width: 120, color: '#888', fontSize: 10, paddingRight: 8, textAlign: 'right', flexShrink: 0 }}>
                  {mission.callsign}
                </div>
                <div style={{ flex: 1, position: 'relative', height: 24, background: '#111', borderRadius: 3 }}>
                  <div
                    onClick={() => setSelectedMission(isSelected ? null : mission)}
                    style={{
                      position: 'absolute',
                      left: `${startPct}%`,
                      width: `${widthPct}%`,
                      height: '100%',
                      background: color + '44',
                      border: `1px solid ${isSelected ? '#fff' : color}`,
                      borderRadius: 3,
                      cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'border-color 0.2s',
                    }}
                  >
                    <span style={{ color, fontSize: 8, fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: '0 4px' }}>
                      {mission.type}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
        {Object.entries(MISSION_COLORS).map(([type, color]) => (
          <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: color }} />
            <span style={{ color: '#888', fontSize: 9 }}>{type}</span>
          </div>
        ))}
      </div>

      {/* Selected detail */}
      {selectedMission && (
        <div style={{
          marginTop: 16, background: '#111', border: `1px solid ${MISSION_COLORS[selectedMission.type]}55`,
          borderRadius: 8, padding: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: MISSION_COLORS[selectedMission.type], fontSize: 16, fontWeight: 'bold' }}>
              {selectedMission.callsign} — {selectedMission.type}
            </span>
            <button onClick={() => setSelectedMission(null)} style={{ background: 'transparent', border: 'none', color: '#555', fontSize: 16, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'AIRCRAFT', value: selectedMission.aircraft, color: '#00e5ff' },
              { label: 'TARGET/AREA', value: selectedMission.target_area, color: '#ffbf00' },
              { label: 'ORDNANCE', value: selectedMission.ordnance, color: '#ff8800' },
              { label: 'STATUS', value: selectedMission.status.toUpperCase().replace('_', ' '), color: selectedMission.status === 'completed' ? '#00ff41' : selectedMission.status === 'in_progress' ? '#ffbf00' : '#888' },
              { label: 'TIME', value: `${String(selectedMission.start_hour).padStart(2, '0')}00—${String(selectedMission.end_hour).padStart(2, '0')}00Z`, color: '#aa66ff' },
            ].map((s) => (
              <div key={s.label}>
                <div style={{ color: '#555', fontSize: 9, letterSpacing: 1 }}>{s.label}</div>
                <div style={{ color: s.color, fontSize: 11, marginTop: 2 }}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
