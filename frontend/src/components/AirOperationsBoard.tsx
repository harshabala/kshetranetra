'use client';

import React, { useState, useEffect, useRef } from 'react';
import { PanelCloseButton } from '@/components/ui';

export type MissionType = 'OCA' | 'DCA' | 'SEAD' | 'CAS' | 'ISR' | 'TRANSPORT' | 'TANKER';

export interface MissionBlock {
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
  ISR: '#00e5ff', TRANSPORT: '#7d8187', TANKER: '#aa66ff',
};

const FALLBACK_MISSIONS: MissionBlock[] = [
  { id: 'PKG-01', callsign: 'VIPER 01', aircraft: '4x F-35A', type: 'OCA', target_area: 'Sector Alpha — Enemy Airbase', ordnance: 'GBU-31 JDAM x8, AIM-120D x8', start_hour: 2, end_hour: 5, status: 'completed' },
  { id: 'PKG-02', callsign: 'EAGLE 11', aircraft: '2x F-15C', type: 'DCA', target_area: 'CAP Station Bravo', ordnance: 'AIM-120C x12, AIM-9X x4', start_hour: 0, end_hour: 4, status: 'completed' },
];

export default function AirOperationsBoard({ missions }: { missions?: MissionBlock[] }) {
  const displayMissions = missions || FALLBACK_MISSIONS;
  const [selectedMission, setSelectedMission] = useState<MissionBlock | null>(null);
  const [currentHour, setCurrentHour] = useState(8);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCurrentHour((h) => (h + 0.1) % 24);
    }, 2000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const missionsByStatus = (status: string) => displayMissions.filter((m) => m.status === status).length;

  const TIME_BLOCKS = Array.from({ length: 12 }, (_, i) => i * 2);

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace', width: '100%' }}>
      {/* Summary bar */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        <span style={{ color: '#7d8187', fontSize: 11 }}>TOTAL SORTIES: <span style={{ color: '#00ff41' }}>{displayMissions.length}</span></span>
        {Object.entries(MISSION_COLORS).map(([type, color]) => {
          const count = displayMissions.filter((m) => m.type === type as MissionType).length;
          if (count === 0) return null;
          return <span key={type} style={{ color, fontSize: 11 }}>{type}: {count}</span>;
        })}
        <span style={{ color: '#7d8187', fontSize: 11 }}>UTIL: <span style={{ color: '#00ff41' }}>87%</span></span>
      </div>

      {/* ATO Grid */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: 900, position: 'relative' }}>
          {/* Time header */}
          <div style={{ display: 'flex', marginBottom: 4, paddingLeft: 120 }}>
            {TIME_BLOCKS.map((h) => (
              <div key={h} style={{ flex: 1, textAlign: 'center', color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>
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
              background: '#ff0040', color: '#fff', fontSize: 11, padding: '1px 4px',
              borderRadius: 2, position: 'absolute', top: -2, left: -14,
            }}>
              {String(Math.floor(currentHour)).padStart(2, '0')}:{String(Math.floor((currentHour % 1) * 60)).padStart(2, '0')}
            </div>
          </div>

          {/* Mission rows */}
          {displayMissions.map((mission) => {
            const startPct = (mission.start_hour / 24) * 100;
            const widthPct = ((mission.end_hour - mission.start_hour) / 24) * 100;
            const color = MISSION_COLORS[mission.type];
            const isSelected = selectedMission?.id === mission.id;

            return (
              <div key={mission.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
                <div style={{ width: 120, color: '#7d8187', fontSize: 11, paddingRight: 8, textAlign: 'right', flexShrink: 0 }}>
                  {mission.callsign}
                </div>
                <div style={{ flex: 1, position: 'relative', height: 24, background: '#191919', borderRadius: 3 }}>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Select mission ${mission.callsign}`}
                    onClick={() => setSelectedMission(isSelected ? null : mission)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedMission(isSelected ? null : mission);
                      }
                    }}
                    className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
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
                    <span style={{ color, fontSize: 11, fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', padding: '0 4px' }}>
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
            <span style={{ color: '#7d8187', fontSize: 11 }}>{type}</span>
          </div>
        ))}
      </div>

      {/* Selected detail */}
      {selectedMission && (
        <div style={{
          marginTop: 16, background: '#191919', border: `1px solid ${MISSION_COLORS[selectedMission.type]}55`,
          borderRadius: 8, padding: 16,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ color: MISSION_COLORS[selectedMission.type], fontSize: 16, fontWeight: 'bold' }}>
              {selectedMission.callsign} — {selectedMission.type}
            </span>
            <PanelCloseButton onClick={() => setSelectedMission(null)} label="Close mission detail" />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { label: 'AIRCRAFT', value: selectedMission.aircraft, color: '#00e5ff' },
              { label: 'TARGET/AREA', value: selectedMission.target_area, color: '#ffbf00' },
              { label: 'ORDNANCE', value: selectedMission.ordnance, color: '#ff7a17' },
              { label: 'STATUS', value: selectedMission.status.toUpperCase().replace('_', ' '), color: selectedMission.status === 'completed' ? '#00ff41' : selectedMission.status === 'in_progress' ? '#ffbf00' : '#7d8187' },
              { label: 'TIME', value: `${String(selectedMission.start_hour).padStart(2, '0')}00—${String(selectedMission.end_hour).padStart(2, '0')}00Z`, color: '#aa66ff' },
            ].map((s) => (
              <div key={s.label}>
                <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>{s.label}</div>
                <div style={{ color: s.color, fontSize: 11, marginTop: 2 }}>{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
