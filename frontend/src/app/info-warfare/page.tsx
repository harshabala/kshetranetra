'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState, useMemo } from 'react';
import { useApiData } from '@/hooks/useApiData';
import DemoDataBadge from '@/components/DemoDataBadge';
import ApiErrorBanner from '@/components/ApiErrorBanner';

interface InfoOp { name: string; actor: string; target: string; type: 'disinformation' | 'propaganda' | 'psyop' | 'election_interference' | 'deep_fake'; platform: string; reach_est: string; status: 'active' | 'countered' | 'ongoing'; description: string; }

const TYPE_COLORS: Record<string, string> = { disinformation: HUD.red, propaganda: '#ff7a17', psyop: HUD.amber, election_interference: '#aa66ff', deep_fake: HUD.cyan };

const FALLBACK_OPS: InfoOp[] = [
  { name: 'Russian IRA Operations', actor: 'RUS', target: 'USA/EU', type: 'disinformation', platform: 'Twitter, Facebook, Reddit', reach_est: '126M+ US users', status: 'ongoing', description: 'Internet Research Agency troll farm operations. Divisive content on race, politics, vaccines. Multiple sock puppet networks.' },
  { name: 'Chinese Wolf Warrior Diplomacy', actor: 'CHN', target: 'Global', type: 'propaganda', platform: 'Twitter, WeChat, TikTok', reach_est: '500M+ accounts', status: 'active', description: 'Aggressive state media and diplomat social media campaigns promoting CCP narratives. COVID origin obfuscation.' },
  { name: 'Operation Ghostwriter', actor: 'BLR/RUS', target: 'POL/LTU/LVA', type: 'election_interference', platform: 'Compromised news sites', reach_est: '10M+ readers', status: 'countered', description: 'GRU-linked campaign using hacked news sites to publish anti-NATO articles. Targeted Baltic and Polish audiences.' },
  { name: 'Hamas October 7 Info Ops', actor: 'Hamas', target: 'Global', type: 'psyop', platform: 'Telegram, TikTok, Twitter', reach_est: '2B+ views', status: 'active', description: 'Strategic release of bodycam and drone footage. Coordinated with physical operations for maximum psychological impact.' },
  { name: 'Iranian Electoral Influence', actor: 'IRN', target: 'USA', type: 'election_interference', platform: 'Email, Social Media', reach_est: '100K+ targets', status: 'countered', description: 'Proud Boys impersonation campaign. Voter intimidation emails. Hack-and-leak of campaign materials.' },
  { name: 'Russian Deep Fake Campaign', actor: 'RUS', target: 'UKR/EU', type: 'deep_fake', platform: 'YouTube, Telegram', reach_est: '50M+ views', status: 'active', description: 'AI-generated video of Zelensky ordering surrender. Deep fake Macron speeches. Rapidly debunked but still viral.' },
  { name: 'PLA Strategic Support Force IO', actor: 'CHN', target: 'TWN', type: 'psyop', platform: 'LINE, Facebook, PTT', reach_est: '23M (Taiwan pop)', status: 'ongoing', description: 'Coordinated campaigns to undermine Taiwan defense morale. Amplify domestic political divisions. Election interference.' },
  { name: 'Doppelganger Campaign', actor: 'RUS', target: 'FRA/DEU/USA', type: 'disinformation', platform: 'Cloned news sites', reach_est: '30M+ impressions', status: 'active', description: 'Network of cloned Western news sites (Le Monde, Spiegel, etc.) publishing pro-Russian articles. Sophisticated domain spoofing.' },
];

export default function InfoWarPage() {
  const { data: OPS, loading, error, apiError, isDemoData } = useApiData('/api/cyber', FALLBACK_OPS);
  const ops = OPS ?? FALLBACK_OPS;
  const [selectedOp, setSelectedOp] = useState<InfoOp | null>(null);

  return (
    <div style={{ background: HUD.bg, minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#dadbdf' }}>
      {isDemoData && <div className="mb-4"><DemoDataBadge /></div>}
      <ApiErrorBanner error={apiError} />
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      <h1 style={{ color: '#ff7a17', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>INFORMATION WARFARE CENTER</h1>
      <p style={{ color: '#7d8187', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>State-sponsored disinformation, PSYOPs, and influence operations</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'TRACKED CAMPAIGNS', value: ops.length, color: '#ff7a17' },
          { label: 'ACTIVE', value: ops.filter((o) => o.status === 'active' || o.status === 'ongoing').length, color: HUD.red },
          { label: 'DEEP FAKES', value: ops.filter((o) => o.type === 'deep_fake').length, color: HUD.cyan },
        ].map((s) => (
          <div key={s.label} style={{ background: '#191919', border: '1px solid #ff880015', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: 12 }}>
        {ops.map((op) => {
          const isSelected = selectedOp?.name === op.name;
          const color = TYPE_COLORS[op.type];
          return (
            <div key={op.name} role="button" tabIndex={0} aria-label={`Inspect information operation ${op.name}`} onClick={() => setSelectedOp(isSelected ? null : op)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedOp(isSelected ? null : op); } }} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze" style={{ background: '#191919', border: `1px solid ${color}33`, borderRadius: 8, padding: 16, cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#dadbdf', fontSize: 14, fontWeight: 'bold' }}>{op.name}</span>
                  <span style={{ background: color + '22', color, padding: '1px 8px', borderRadius: 3, fontSize: 11, textTransform: 'uppercase' }}>{op.type.replace('_', ' ')}</span>
                </div>
                <span style={{ color: op.status === 'countered' ? HUD.green : HUD.red, fontSize: 11, textTransform: 'uppercase' }}>{op.status}</span>
              </div>
              <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#7d8187' }}>
                <span>Actor: <span style={{ color: HUD.red }}>{op.actor}</span></span>
                <span>Target: <span style={{ color: HUD.cyan }}>{op.target}</span></span>
                <span>Reach: <span style={{ color: HUD.amber }}>{op.reach_est}</span></span>
              </div>
              {isSelected && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.6, marginBottom: 6 }}>{op.description}</div>
                  <div style={{ color: '#7d8187', fontSize: 11 }}>Platforms: <span style={{ color: '#aa66ff' }}>{op.platform}</span></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
