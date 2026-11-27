'use client';

import React, { useState, useEffect, useRef } from 'react';
import { FilterSelect } from '@/components/ui';

interface CyberAttack {
  id: string;
  source_country: string;
  target_country: string;
  attack_type: 'DDoS' | 'ransomware' | 'APT' | 'supply_chain' | 'zero_day' | 'phishing' | 'wiper';
  target_sector: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  attribution_confidence: number;
  description: string;
  timestamp: string;
}

const ATTACK_COLORS: Record<string, string> = {
  DDoS: '#00e5ff', ransomware: '#ff0040', APT: '#ff7a17', supply_chain: '#aa66ff',
  zero_day: '#ffbf00', phishing: '#00ff41', wiper: '#ff6b9d',
};
const SEV_COLORS: Record<string, string> = { critical: '#ff0040', high: '#ff7a17', medium: '#ffbf00', low: '#00ff41' };

const ATTACKS: CyberAttack[] = [
  { id: 'CYBER-001', source_country: 'RUS', target_country: 'UKR', attack_type: 'wiper', target_sector: 'Energy Grid', severity: 'critical', attribution_confidence: 92, description: 'Industroyer2 variant targeting Ukrainian power grid SCADA systems', timestamp: '2024-12-15T03:42:00Z' },
  { id: 'CYBER-002', source_country: 'CHN', target_country: 'USA', attack_type: 'APT', target_sector: 'Defense Contractors', severity: 'critical', attribution_confidence: 87, description: 'APT41 campaign targeting F-35 supply chain data exfiltration', timestamp: '2024-11-28T14:15:00Z' },
  { id: 'CYBER-003', source_country: 'PRK', target_country: 'KOR', attack_type: 'ransomware', target_sector: 'Financial Services', severity: 'high', attribution_confidence: 78, description: 'Lazarus Group cryptocurrency exchange attack. $200M estimated theft', timestamp: '2024-10-05T09:30:00Z' },
  { id: 'CYBER-004', source_country: 'IRN', target_country: 'ISR', attack_type: 'DDoS', target_sector: 'Water Infrastructure', severity: 'high', attribution_confidence: 65, description: 'Coordinated DDoS against Israeli water treatment facilities', timestamp: '2024-09-18T22:00:00Z' },
  { id: 'CYBER-005', source_country: 'CHN', target_country: 'TWN', attack_type: 'APT', target_sector: 'Semiconductor Manufacturing', severity: 'critical', attribution_confidence: 91, description: 'APT10 targeting TSMC supplier network. IP theft of 3nm process data', timestamp: '2024-08-22T06:15:00Z' },
  { id: 'CYBER-006', source_country: 'RUS', target_country: 'USA', attack_type: 'supply_chain', target_sector: 'Government IT', severity: 'critical', attribution_confidence: 85, description: 'SVR-linked supply chain compromise of federal IT management platform', timestamp: '2024-07-10T11:45:00Z' },
  { id: 'CYBER-007', source_country: 'CHN', target_country: 'IND', attack_type: 'APT', target_sector: 'Power Grid', severity: 'high', attribution_confidence: 72, description: 'RedEcho targeting Indian power grid control systems in Ladakh border region', timestamp: '2024-06-03T18:30:00Z' },
  { id: 'CYBER-008', source_country: 'PRK', target_country: 'JPN', attack_type: 'phishing', target_sector: 'Aerospace', severity: 'medium', attribution_confidence: 68, description: 'Kimsuky spear-phishing campaign against JAXA and defense contractors', timestamp: '2024-05-20T08:00:00Z' },
  { id: 'CYBER-009', source_country: 'IRN', target_country: 'SAU', attack_type: 'wiper', target_sector: 'Oil & Gas', severity: 'high', attribution_confidence: 75, description: 'Shamoon variant targeting Saudi Aramco operational technology networks', timestamp: '2024-04-15T01:20:00Z' },
  { id: 'CYBER-010', source_country: 'RUS', target_country: 'GBR', attack_type: 'zero_day', target_sector: 'Intelligence Services', severity: 'critical', attribution_confidence: 80, description: 'Cozy Bear zero-day exploit chain targeting MI5/MI6 communications', timestamp: '2024-03-08T16:00:00Z' },
  { id: 'CYBER-011', source_country: 'CHN', target_country: 'AUS', attack_type: 'APT', target_sector: 'Parliament', severity: 'high', attribution_confidence: 82, description: 'APT31 persistent access to Australian Parliamentary networks', timestamp: '2024-02-14T10:30:00Z' },
  { id: 'CYBER-012', source_country: 'IRN', target_country: 'USA', attack_type: 'ransomware', target_sector: 'Healthcare', severity: 'high', attribution_confidence: 60, description: 'Fox Kitten ransomware targeting US hospital systems', timestamp: '2024-01-22T05:45:00Z' },
];

export default function CyberAttackMap() {
  const [selectedAttack, setSelectedAttack] = useState<CyberAttack | null>(null);
  const [filterType, setFilterType] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const filtered = filterType ? ATTACKS.filter((a) => a.attack_type === filterType) : ATTACKS;

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setCurrentIdx((i) => (i + 1) % filtered.length);
    }, 3000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [filtered.length]);

  const currentAttack = filtered[currentIdx];

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #ff004033', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <FilterSelect label="Filter cyber attacks by type" value={filterType} onChange={(e) => setFilterType(e.target.value)} className="text-hostile border-hostile/25">
          <option value="">All Attack Types</option>
          {Object.keys(ATTACK_COLORS).map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
        </FilterSelect>
      </div>

      {/* Live feed banner */}
      {currentAttack && (
        <div style={{ background: '#110000', border: '1px solid #ff004055', borderRadius: 6, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: '#ff0040' }}>
            <div style={{ width: 8, height: 8, borderRadius: 4, background: '#ff0040', animation: 'pulse 1.5s infinite' }} />
          </div>
          <span style={{ color: '#ff0040', fontSize: 11, fontWeight: 'bold', letterSpacing: 1 }}>LIVE</span>
          <span style={{ color: '#ff7a17', fontSize: 11 }}>{currentAttack.source_country} → {currentAttack.target_country}</span>
          <span style={{ color: ATTACK_COLORS[currentAttack.attack_type], fontSize: 11 }}>{currentAttack.attack_type.toUpperCase()}</span>
          <span style={{ color: '#7d8187', fontSize: 11, flex: 1, textAlign: 'right' }}>{currentAttack.target_sector}</span>
        </div>
      )}

      {/* Attack feed */}
      <div style={{ display: 'grid', gap: 6 }}>
        {filtered.map((attack) => {
          const isSelected = selectedAttack?.id === attack.id;
          const color = ATTACK_COLORS[attack.attack_type];
          return (
            <div
              key={attack.id}
              role="button"
              tabIndex={0}
              aria-label={`Inspect cyber attack ${attack.source_country} to ${attack.target_country}`}
              onClick={() => setSelectedAttack(isSelected ? null : attack)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedAttack(isSelected ? null : attack);
                }
              }}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
              style={{ background: '#191919', border: `1px solid ${color}22`, borderRadius: 6, padding: 10, cursor: 'pointer' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 6, height: 6, borderRadius: 3, background: SEV_COLORS[attack.severity] }} />
                  <span style={{ color: '#ff0040', fontSize: 11, fontWeight: 'bold' }}>{attack.source_country}</span>
                  <span style={{ color: '#7d8187', fontSize: 11 }}>→</span>
                  <span style={{ color: '#00e5ff', fontSize: 11, fontWeight: 'bold' }}>{attack.target_country}</span>
                  <span style={{ background: color + '22', color, padding: '1px 6px', borderRadius: 3, fontSize: 11 }}>{attack.attack_type.replace('_', ' ')}</span>
                </div>
                <span style={{ color: '#7d8187', fontSize: 11 }}>{attack.timestamp.split('T')[0]}</span>
              </div>
              {isSelected && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, marginBottom: 8 }}>
                    <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>TARGET SECTOR</div><div style={{ color: '#ffbf00', fontSize: 11 }}>{attack.target_sector}</div></div>
                    <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>SEVERITY</div><div style={{ color: SEV_COLORS[attack.severity], fontSize: 11, textTransform: 'uppercase' }}>{attack.severity}</div></div>
                    <div><div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>ATTRIBUTION</div><div style={{ color: attack.attribution_confidence > 80 ? '#ff0040' : '#ffbf00', fontSize: 11 }}>{attack.attribution_confidence}% confidence</div></div>
                  </div>
                  <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.6 }}>{attack.description}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
