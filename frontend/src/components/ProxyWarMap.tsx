'use client';

import React, { useState, useMemo } from 'react';
import { FilterSelect } from '@/components/ui';

interface ConflictParty {
  name: string;
  backers: string[];
  role: 'state_actor' | 'proxy' | 'militia' | 'insurgent';
}

interface ProxyConflict {
  name: string;
  region: string;
  parties: ConflictParty[];
  weapons_supplied: string[];
  casualties_est: string;
  status: 'active' | 'frozen' | 'escalating' | 'de_escalating';
  start_year: number;
}

interface ProxyWarMapProps {
  conflicts: ProxyConflict[];
}

const STATUS_COLORS: Record<string, string> = {
  active: '#ff0040', frozen: '#00e5ff', escalating: '#ff0040', de_escalating: '#ffbf00',
};
const ROLE_COLORS: Record<string, string> = {
  state_actor: '#00e5ff', proxy: '#ff0040', militia: '#ffbf00', insurgent: '#ff7a17',
};
const LINK_TYPES = ['arms', 'funding', 'training', 'intelligence'];

export default function ProxyWarMap({ conflicts }: ProxyWarMapProps) {
  const [filterStatus, setFilterStatus] = useState('');
  const [filterRegion, setFilterRegion] = useState('');
  const [selectedConflict, setSelectedConflict] = useState<ProxyConflict | null>(null);

  const regions = useMemo(() => Array.from(new Set(conflicts.map((c) => c.region))).sort(), [conflicts]);

  const filtered = useMemo(() => {
    let result = [...conflicts];
    if (filterStatus) result = result.filter((c) => c.status === filterStatus);
    if (filterRegion) result = result.filter((c) => c.region === filterRegion);
    return result;
  }, [conflicts, filterStatus, filterRegion]);

  return (
    <div style={{ background: '#0a0a0a', border: '1px solid #00ff4133', borderRadius: 8, padding: 24, fontFamily: 'monospace' }}>
      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        <FilterSelect label="Filter proxy conflicts by status" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="escalating">Escalating</option>
          <option value="de_escalating">De-escalating</option>
          <option value="frozen">Frozen</option>
        </FilterSelect>
        <FilterSelect label="Filter proxy conflicts by region" value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)} className="text-accent-breeze border-accent-breeze/25">
          <option value="">All Regions</option>
          {regions.map((r) => <option key={r} value={r}>{r}</option>)}
        </FilterSelect>
      </div>

      {/* Conflict node diagrams */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(480px, 1fr))', gap: 16 }}>
        {filtered.map((conflict) => {
          const sc = STATUS_COLORS[conflict.status];
          const isSelected = selectedConflict?.name === conflict.name;
          return (
            <div key={conflict.name}
              role="button"
              tabIndex={0}
              aria-label={`Inspect proxy conflict ${conflict.name}`}
              onClick={() => setSelectedConflict(isSelected ? null : conflict)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedConflict(isSelected ? null : conflict);
                }
              }}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
              style={{
                background: '#191919', border: `1px solid ${sc}33`, borderRadius: 8,
                padding: 16, cursor: 'pointer', transition: 'border-color 0.3s',
              }}
            >
              {/* SVG node diagram */}
              <svg width="100%" viewBox="0 0 480 200" style={{ display: 'block', marginBottom: 12 }}>
                {/* Central conflict node */}
                <rect x={180} y={70} width={120} height={40} rx={6}
                  fill={sc + '22'} stroke={sc} strokeWidth={2}
                />
                {conflict.status === 'escalating' && (
                  <rect x={180} y={70} width={120} height={40} rx={6}
                    fill="none" stroke={sc} strokeWidth={2} opacity={0.5}>
                    <animate attributeName="opacity" values="0.5;0;0.5" dur="1.5s" repeatCount="indefinite" />
                  </rect>
                )}
                <text x={240} y={85} textAnchor="middle" fill={sc} fontSize="11" fontFamily="monospace" fontWeight="bold">
                  {conflict.name.length > 18 ? conflict.name.slice(0, 18) + '...' : conflict.name}
                </text>
                <text x={240} y={100} textAnchor="middle" fill="#7d8187" fontSize="11" fontFamily="monospace">
                  Since {conflict.start_year}
                </text>

                {/* Party nodes */}
                {conflict.parties.map((party, pi) => {
                  const total = conflict.parties.length;
                  const angle = ((pi / total) * Math.PI * 2) - Math.PI / 2;
                  const r = 80;
                  const px = 240 + r * Math.cos(angle);
                  const py = 90 + r * Math.sin(angle);
                  const rc = ROLE_COLORS[party.role];

                  return (
                    <g key={pi}>
                      {/* Line to center */}
                      <line x1={240} y1={90} x2={px} y2={py} stroke={rc + '55'} strokeWidth={1} strokeDasharray="4,2" />
                      {/* Party node */}
                      <circle cx={px} cy={py} r={20} fill={rc + '15'} stroke={rc} strokeWidth={1.5} />
                      <text x={px} y={py - 3} textAnchor="middle" fill={rc} fontSize="11" fontFamily="monospace" fontWeight="bold">
                        {party.name.length > 10 ? party.name.slice(0, 10) + '..' : party.name}
                      </text>
                      <text x={px} y={py + 7} textAnchor="middle" fill="#7d8187" fontSize="11" fontFamily="monospace">
                        {party.role.replace('_', ' ')}
                      </text>

                      {/* Backer labels */}
                      {party.backers.map((backer, bi) => {
                        const bAngle = angle + ((bi - (party.backers.length - 1) / 2) * 0.3);
                        const br = 40;
                        const bx = px + br * Math.cos(bAngle);
                        const by = py + br * Math.sin(bAngle);
                        const linkType = LINK_TYPES[bi % LINK_TYPES.length];
                        return (
                          <g key={bi}>
                            <line x1={px} y1={py} x2={bx} y2={by} stroke="#00ff4133" strokeWidth={0.5} />
                            <text x={bx} y={by} textAnchor="middle" fill="#00ff41" fontSize="11" fontFamily="monospace">
                              {backer}
                            </text>
                            <text x={(px + bx) / 2} y={(py + by) / 2 - 3} textAnchor="middle" fill="#212327" fontSize="11" fontFamily="monospace">
                              {linkType}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>

              {/* Status badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#7d8187', fontSize: 11 }}>{conflict.region}</span>
                <span style={{
                  background: sc + '22', color: sc,
                  padding: '2px 10px', borderRadius: 4, fontSize: 11, fontWeight: 'bold',
                  letterSpacing: 1, textTransform: 'uppercase',
                }}>{conflict.status.replace('_', ' ')}</span>
              </div>

              {/* Detail panel */}
              {isSelected && (
                <div style={{ marginTop: 12, padding: 12, background: '#0a0a0a', borderRadius: 6, borderLeft: `3px solid ${sc}` }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 8 }}>
                    <div>
                      <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>CASUALTIES EST.</div>
                      <div style={{ color: '#ff0040', fontSize: 13 }}>{conflict.casualties_est}</div>
                    </div>
                    <div>
                      <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>START YEAR</div>
                      <div style={{ color: '#ffbf00', fontSize: 13 }}>{conflict.start_year}</div>
                    </div>
                  </div>
                  <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 1, marginBottom: 4 }}>WEAPONS SUPPLIED</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {conflict.weapons_supplied.map((w) => (
                      <span key={w} style={{ background: '#ff004011', color: '#ff7a17', padding: '2px 6px', borderRadius: 3, fontSize: 11 }}>{w}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
