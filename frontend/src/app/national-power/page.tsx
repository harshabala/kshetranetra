'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import NationalPowerIndex from '@/components/NationalPowerIndex';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_COUNTRIES = [
  { code: 'USA', name: 'United States', scores: { military: 95, economic: 92, diplomatic: 88, informational: 93, technological: 96, geographic: 78 } },
  { code: 'CHN', name: 'China', scores: { military: 88, economic: 90, diplomatic: 75, informational: 82, technological: 88, geographic: 85 } },
  { code: 'RUS', name: 'Russia', scores: { military: 82, economic: 48, diplomatic: 65, informational: 70, technological: 62, geographic: 90 } },
  { code: 'IND', name: 'India', scores: { military: 72, economic: 62, diplomatic: 68, informational: 55, technological: 58, geographic: 82 } },
  { code: 'GBR', name: 'United Kingdom', scores: { military: 68, economic: 65, diplomatic: 82, informational: 78, technological: 75, geographic: 35 } },
  { code: 'FRA', name: 'France', scores: { military: 66, economic: 60, diplomatic: 80, informational: 72, technological: 70, geographic: 42 } },
  { code: 'JPN', name: 'Japan', scores: { military: 55, economic: 72, diplomatic: 65, informational: 70, technological: 85, geographic: 30 } },
  { code: 'KOR', name: 'South Korea', scores: { military: 58, economic: 55, diplomatic: 52, informational: 65, technological: 78, geographic: 18 } },
  { code: 'ISR', name: 'Israel', scores: { military: 65, economic: 42, diplomatic: 55, informational: 80, technological: 82, geographic: 8 } },
  { code: 'TUR', name: 'Turkey', scores: { military: 60, economic: 45, diplomatic: 58, informational: 50, technological: 52, geographic: 55 } },
  { code: 'IRN', name: 'Iran', scores: { military: 50, economic: 28, diplomatic: 42, informational: 48, technological: 45, geographic: 60 } },
  { code: 'PAK', name: 'Pakistan', scores: { military: 52, economic: 22, diplomatic: 40, informational: 35, technological: 32, geographic: 48 } },
];

const WEIGHTS = { military: 0.25, economic: 0.20, diplomatic: 0.15, informational: 0.15, technological: 0.15, geographic: 0.10 };

function compositeScore(scores: typeof FALLBACK_COUNTRIES[0]['scores']): number {
  return Math.round(
    scores.military * WEIGHTS.military +
    scores.economic * WEIGHTS.economic +
    scores.diplomatic * WEIGHTS.diplomatic +
    scores.informational * WEIGHTS.informational +
    scores.technological * WEIGHTS.technological +
    scores.geographic * WEIGHTS.geographic
  );
}

const FLAG_EMOJIS: Record<string, string> = {
  USA: '🇺🇸', CHN: '🇨🇳', RUS: '🇷🇺', IND: '🇮🇳', GBR: '🇬🇧', FRA: '🇫🇷',
  JPN: '🇯🇵', KOR: '🇰🇷', ISR: '🇮🇱', TUR: '🇹🇷', IRN: '🇮🇷', PAK: '🇵🇰',
};

const DIM_COLORS: Record<string, string> = {
  military: HUD.red,
  economic: HUD.amber,
  diplomatic: HUD.cyan,
  informational: '#aa66ff',
  technological: HUD.green,
  geographic: '#ff7a17',
};

export default function NationalPowerPage() {
  const { data: COUNTRIES, loading, error, apiError, isDemoData } = useApiData('/api/military-balance', FALLBACK_COUNTRIES);
  const countries = COUNTRIES ?? FALLBACK_COUNTRIES;

  const rankedCountries = [...countries]
    .map((c) => ({ ...c, composite: compositeScore(c.scores) }))
    .sort((a, b) => b.composite - a.composite);

  return (
    <PageWrapper title="NATIONAL POWER INDEX" subtitle="COMPOSITE NATIONAL POWER ASSESSMENT ACROSS 6 MIDGET DIMENSIONS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8">

      <NationalPowerIndex countries={countries} />

      {/* Ranked Table */}
      <div style={{ marginTop: 40, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${HUD.green}33` }}>
              <th style={{ padding: '10px 8px', textAlign: 'left', color: HUD.green, fontSize: 11, letterSpacing: 1 }}>RANK</th>
              <th style={{ padding: '10px 8px', textAlign: 'left', color: HUD.green, fontSize: 11, letterSpacing: 1 }}></th>
              <th style={{ padding: '10px 8px', textAlign: 'left', color: HUD.green, fontSize: 11, letterSpacing: 1 }}>COUNTRY</th>
              <th style={{ padding: '10px 8px', textAlign: 'left', color: HUD.green, fontSize: 11, letterSpacing: 1, minWidth: 200 }}>COMPOSITE SCORE</th>
              {['MIL', 'ECO', 'DIP', 'INF', 'TECH', 'GEO'].map((d) => (
                <th key={d} style={{ padding: '10px 4px', textAlign: 'center', color: '#7d8187', fontSize: 11, letterSpacing: 1 }}>{d}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rankedCountries.map((c, i) => (
              <tr key={c.code} style={{ borderBottom: '1px solid #ffffff08', transition: 'background 0.2s' }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#191919')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <td style={{ padding: '10px 8px', color: i < 3 ? HUD.amber : '#7d8187', fontWeight: i < 3 ? 'bold' : 'normal', fontSize: 16 }}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                </td>
                <td style={{ padding: '10px 4px', fontSize: 20 }}>{FLAG_EMOJIS[c.code] || ''}</td>
                <td style={{ padding: '10px 8px', color: '#dadbdf', fontWeight: 'bold' }}>{c.name}</td>
                <td style={{ padding: '10px 8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, background: '#191919', borderRadius: 4, height: 14, overflow: 'hidden' }}>
                      <div style={{
                        width: `${c.composite}%`,
                        height: '100%',
                        background: `linear-gradient(90deg, ${HUD.green}, ${c.composite > 80 ? HUD.cyan : c.composite > 60 ? HUD.amber : HUD.red})`,
                        borderRadius: 4,
                        transition: 'width 0.5s ease',
                      }} />
                    </div>
                    <span style={{ color: HUD.green, fontSize: 12, minWidth: 28 }}>{c.composite}</span>
                  </div>
                </td>
                {(['military', 'economic', 'diplomatic', 'informational', 'technological', 'geographic'] as const).map((dim) => (
                  <td key={dim} style={{ padding: '10px 4px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                      <div style={{ width: 32, background: '#191919', borderRadius: 2, height: 6, overflow: 'hidden' }}>
                        <div style={{
                          width: `${c.scores[dim]}%`,
                          height: '100%',
                          background: DIM_COLORS[dim],
                          borderRadius: 2,
                        }} />
                      </div>
                      <span style={{ color: '#666', fontSize: 11 }}>{c.scores[dim]}</span>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </PageWrapper>
  );
}
