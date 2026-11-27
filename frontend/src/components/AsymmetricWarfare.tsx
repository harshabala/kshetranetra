'use client';

import React, { useState } from 'react';

interface AsymmetricScenario {
  name: string;
  conventional_force: {
    country: string;
    personnel: number;
    equipment: string[];
  };
  asymmetric_force: {
    name: string;
    personnel: number;
    tactics: string[];
    weapons: string[];
  };
  terrain: string;
  conflict_type: string;
  historical_example: string;
  asymmetric_advantages: string[];
  conventional_vulnerabilities: string[];
  likely_outcome: string;
}

interface AsymmetricWarfareProps {
  scenarios: AsymmetricScenario[];
}

const TYPE_COLORS: Record<string, string> = {
  insurgency: '#ff0040',
  'hybrid warfare': '#aa66ff',
  'proxy war': '#ffbf00',
  guerrilla: '#00ff41',
  terrorism: '#ff7a17',
  'urban defense': '#00e5ff',
  'mountain COIN': '#ff6b9d',
  'counterinsurgency': '#ffbf00',
  'jungle COIN': '#00ff41',
  COIN: '#ffbf00',
};

export default function AsymmetricWarfare({ scenarios }: AsymmetricWarfareProps) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontFamily: 'monospace' }}>
      {scenarios.map((sc, i) => {
        const expanded = expandedIdx === i;
        const typeColor = TYPE_COLORS[sc.conflict_type.toLowerCase()] || '#7d8187';
        return (
          <div
            key={i}
            style={{
              background: '#0a0a0a',
              border: `1px solid ${expanded ? typeColor + '55' : '#ffffff10'}`,
              borderRadius: 8,
              overflow: 'hidden',
              transition: 'border-color 0.3s',
            }}
          >
            {/* Header */}
            <div
              key={sc.name}
              role="button"
              tabIndex={0}
              aria-expanded={expanded}
              aria-label={`Toggle ${sc.name} scenario`}
              onClick={() => setExpandedIdx(expanded ? null : i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpandedIdx(expanded ? null : i);
                }
              }}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 20px', cursor: 'pointer', background: expanded ? '#191919' : 'transparent',
                transition: 'background 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: '#dadbdf', fontSize: 15, fontWeight: 'bold' }}>{sc.name}</span>
                <span style={{
                  background: typeColor + '22',
                  color: typeColor,
                  padding: '3px 10px',
                  borderRadius: 4,
                  fontSize: 11,
                  fontWeight: 'bold',
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                }}>{sc.conflict_type}</span>
              </div>
              <span style={{ color: '#7d8187', fontSize: 18, transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
            </div>

            {/* Expanded content */}
            {expanded && (
              <div style={{ padding: '0 20px 20px' }}>
                <div style={{ color: '#7d8187', fontSize: 11, marginBottom: 12 }}>TERRAIN: <span style={{ color: '#ffbf00' }}>{sc.terrain}</span></div>

                {/* Two columns: Conventional vs Asymmetric */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  {/* Conventional */}
                  <div style={{ background: '#0a1a2a', border: '1px solid #00e5ff22', borderRadius: 6, padding: 14 }}>
                    <div style={{ color: '#00e5ff', fontSize: 11, letterSpacing: 2, marginBottom: 10, fontWeight: 'bold' }}>CONVENTIONAL FORCE</div>
                    <div style={{ color: '#dadbdf', fontSize: 14, fontWeight: 'bold', marginBottom: 6 }}>{sc.conventional_force.country}</div>
                    <div style={{ color: '#7d8187', fontSize: 11, marginBottom: 8 }}>Personnel: <span style={{ color: '#dadbdf' }}>{sc.conventional_force.personnel.toLocaleString()}</span></div>
                    <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>EQUIPMENT</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {sc.conventional_force.equipment.map((eq) => (
                        <span key={eq} style={{ background: '#00e5ff11', color: '#00e5ff', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{eq}</span>
                      ))}
                    </div>
                  </div>

                  {/* Asymmetric */}
                  <div style={{ background: '#1a0a0a', border: '1px solid #ff004022', borderRadius: 6, padding: 14 }}>
                    <div style={{ color: '#ff0040', fontSize: 11, letterSpacing: 2, marginBottom: 10, fontWeight: 'bold' }}>ASYMMETRIC FORCE</div>
                    <div style={{ color: '#dadbdf', fontSize: 14, fontWeight: 'bold', marginBottom: 6 }}>{sc.asymmetric_force.name}</div>
                    <div style={{ color: '#7d8187', fontSize: 11, marginBottom: 8 }}>Personnel: <span style={{ color: '#dadbdf' }}>{sc.asymmetric_force.personnel.toLocaleString()}</span></div>
                    <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>TACTICS</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                      {sc.asymmetric_force.tactics.map((t) => (
                        <span key={t} style={{ background: '#ff004011', color: '#ff0040', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{t}</span>
                      ))}
                    </div>
                    <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>WEAPONS</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {sc.asymmetric_force.weapons.map((w) => (
                        <span key={w} style={{ background: '#ff004011', color: '#ff7a17', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{w}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Advantages / Vulnerabilities */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
                  <div>
                    <div style={{ color: '#ff0040', fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>ASYMMETRIC ADVANTAGES</div>
                    {sc.asymmetric_advantages.map((a, j) => (
                      <div key={j} style={{ color: '#ff7a17', fontSize: 11, padding: '3px 0', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <span style={{ color: '#ff0040' }}>▸</span> {a}
                      </div>
                    ))}
                  </div>
                  <div>
                    <div style={{ color: '#00e5ff', fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>CONVENTIONAL VULNERABILITIES</div>
                    {sc.conventional_vulnerabilities.map((v, j) => (
                      <div key={j} style={{ color: '#ffbf00', fontSize: 11, padding: '3px 0', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                        <span style={{ color: '#ffbf00' }}>▸</span> {v}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Historical example */}
                <div style={{
                  background: '#191919', border: '1px solid #ffbf0022', borderRadius: 6,
                  padding: 14, marginBottom: 12, borderLeft: '3px solid #ffbf00',
                }}>
                  <div style={{ color: '#ffbf00', fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>HISTORICAL EXAMPLE</div>
                  <div style={{ color: '#dadbdf', fontSize: 12, lineHeight: 1.6 }}>{sc.historical_example}</div>
                </div>

                {/* Likely outcome */}
                <div style={{ background: '#191919', borderRadius: 6, padding: 14 }}>
                  <div style={{ color: '#00ff41', fontSize: 11, letterSpacing: 2, marginBottom: 6 }}>LIKELY OUTCOME</div>
                  <div style={{ color: '#dadbdf', fontSize: 12, lineHeight: 1.6 }}>{sc.likely_outcome}</div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
