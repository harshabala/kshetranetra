'use client';

import React, { useState } from 'react';

interface Ship {
  name: string;
  hull_number: string;
  class: string;
  type: 'carrier' | 'destroyer' | 'cruiser' | 'frigate' | 'submarine' | 'amphibious' | 'supply';
  status: 'flagship' | 'escort' | 'screen' | 'support';
  weapons: string[];
}

interface TaskForceData {
  name: string;
  flag_country: string;
  mission: string;
  ships: Ship[];
}

interface NavalTaskForceProps {
  taskForce: TaskForceData;
}

const SHIP_POSITIONS: Record<string, { x: number; y: number }[]> = {
  carrier: [{ x: 300, y: 200 }],
  cruiser: [{ x: 200, y: 150 }, { x: 400, y: 150 }],
  destroyer: [{ x: 150, y: 200 }, { x: 250, y: 100 }, { x: 350, y: 100 }, { x: 450, y: 200 }],
  frigate: [{ x: 100, y: 250 }, { x: 200, y: 280 }, { x: 400, y: 280 }, { x: 500, y: 250 }],
  submarine: [{ x: 250, y: 60 }, { x: 350, y: 60 }],
  supply: [{ x: 300, y: 340 }],
  amphibious: [{ x: 300, y: 310 }],
};

const TYPE_COLORS: Record<string, string> = {
  carrier: '#ff0040',
  destroyer: '#00e5ff',
  cruiser: '#ffbf00',
  frigate: '#00ff41',
  submarine: '#aa66ff',
  amphibious: '#ff7a17',
  supply: '#7d8187',
};

function ShipIcon({ type, x, y, selected, onClick }: { type: string; x: number; y: number; selected: boolean; onClick: () => void }) {
  const color = TYPE_COLORS[type] || '#7d8187';
  const stroke = selected ? '#ffffff' : color;
  const sw = selected ? 2.5 : 1.5;

  switch (type) {
    case 'carrier':
      return <rect x={x - 25} y={y - 10} width={50} height={20} rx={3} fill={color + '33'} stroke={stroke} strokeWidth={sw} style={{ cursor: 'pointer' }} onClick={onClick} />;
    case 'destroyer':
    case 'cruiser':
      return <polygon points={`${x},${y - 10} ${x + 14},${y + 8} ${x - 14},${y + 8}`} fill={color + '33'} stroke={stroke} strokeWidth={sw} style={{ cursor: 'pointer' }} onClick={onClick} />;
    case 'frigate':
      return <polygon points={`${x},${y - 8} ${x + 10},${y + 6} ${x - 10},${y + 6}`} fill={color + '33'} stroke={stroke} strokeWidth={sw} style={{ cursor: 'pointer' }} onClick={onClick} />;
    case 'submarine':
      return <ellipse cx={x} cy={y} rx={16} ry={7} fill={color + '33'} stroke={stroke} strokeWidth={sw} style={{ cursor: 'pointer' }} onClick={onClick} />;
    case 'supply':
    case 'amphibious':
      return <rect x={x - 12} y={y - 6} width={24} height={12} rx={2} fill={color + '33'} stroke={stroke} strokeWidth={sw} style={{ cursor: 'pointer' }} onClick={onClick} />;
    default:
      return <circle cx={x} cy={y} r={6} fill={color + '33'} stroke={stroke} strokeWidth={sw} style={{ cursor: 'pointer' }} onClick={onClick} />;
  }
}

export default function NavalTaskForce({ taskForce }: NavalTaskForceProps) {
  const [selectedShip, setSelectedShip] = useState<Ship | null>(null);

  const shipsByType: Record<string, Ship[]> = {};
  taskForce.ships.forEach((ship) => {
    if (!shipsByType[ship.type]) shipsByType[ship.type] = [];
    shipsByType[ship.type].push(ship);
  });

  const typeCount: Record<string, number> = {};
  taskForce.ships.forEach((s) => { typeCount[s.type] = (typeCount[s.type] || 0) + 1; });

  const shipPositionMap: { ship: Ship; x: number; y: number }[] = [];
  Object.entries(shipsByType).forEach(([type, ships]) => {
    const positions = SHIP_POSITIONS[type] || [];
    ships.forEach((ship, i) => {
      const pos = positions[i] || { x: 300 + (i - ships.length / 2) * 50, y: 200 };
      shipPositionMap.push({ ship, x: pos.x, y: pos.y });
    });
  });

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #001a3355', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Mission banner */}
      <div style={{
        background: '#001a33', border: '1px solid #00e5ff33', borderRadius: 6,
        padding: '12px 20px', marginBottom: 20, textAlign: 'center',
      }}>
        <div style={{ color: '#00e5ff', fontSize: 16, fontWeight: 'bold', letterSpacing: 3 }}>{taskForce.name}</div>
        <div style={{ color: '#7d8187', fontSize: 11, marginTop: 4 }}>MISSION: {taskForce.mission}</div>
      </div>

      {/* Formation diagram */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
        <svg width="100%" viewBox="0 0 600 400" style={{ maxWidth: 600 }}>
          {/* Grid */}
          <defs>
            <pattern id="navGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#001a3322" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="600" height="400" fill="url(#navGrid)" />

          {/* Direction indicator */}
          <line x1="300" y1="10" x2="300" y2="30" stroke="#00e5ff33" strokeWidth={1} markerEnd="url(#arrow)" />
          <text x="300" y="8" textAnchor="middle" fill="#00e5ff44" fontSize="11" fontFamily="monospace">HEADING</text>

          {/* Ships */}
          {shipPositionMap.map(({ ship, x, y }, i) => (
            <g key={i}>
              <ShipIcon
                type={ship.type}
                x={x} y={y}
                selected={selectedShip?.name === ship.name}
                onClick={() => setSelectedShip(selectedShip?.name === ship.name ? null : ship)}
              />
              <text x={x} y={y + 22} textAnchor="middle" fill="#7d8187" fontSize="11" fontFamily="monospace">{ship.hull_number}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* Ship count */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 16, flexWrap: 'wrap' }}>
        {Object.entries(typeCount).map(([type, count]) => (
          <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 10, height: 10, borderRadius: 2, background: TYPE_COLORS[type] || '#7d8187' }} />
            <span style={{ color: '#7d8187', fontSize: 11, textTransform: 'uppercase' }}>{type}: {count}</span>
          </div>
        ))}
      </div>

      {/* Selected ship detail */}
      {selectedShip && (
        <div style={{
          background: '#001a33', border: `1px solid ${TYPE_COLORS[selectedShip.type] || '#7d8187'}55`,
          borderRadius: 8, padding: 16, marginTop: 12,
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <span style={{ color: '#dadbdf', fontSize: 16, fontWeight: 'bold' }}>{selectedShip.name}</span>
              <span style={{ color: '#7d8187', fontSize: 12, marginLeft: 8 }}>{selectedShip.hull_number}</span>
            </div>
            <button onClick={() => setSelectedShip(null)} aria-label="Close ship detail" style={{ background: 'transparent', border: 'none', color: '#7d8187', fontSize: 16, cursor: 'pointer' }}>✕</button>
          </div>
          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 10 }}>
            <div><span style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>CLASS</span><div style={{ color: '#00e5ff', fontSize: 12 }}>{selectedShip.class}</div></div>
            <div><span style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>TYPE</span><div style={{ color: TYPE_COLORS[selectedShip.type], fontSize: 12, textTransform: 'uppercase' }}>{selectedShip.type}</div></div>
            <div><span style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>STATUS</span><div style={{ color: '#ffbf00', fontSize: 12, textTransform: 'uppercase' }}>{selectedShip.status}</div></div>
          </div>
          <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>WEAPONS</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {selectedShip.weapons.map((w) => (
              <span key={w} style={{ background: '#00e5ff11', color: '#00e5ff', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{w}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
