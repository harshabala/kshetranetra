'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import { useApiData } from '@/hooks/useApiData';
import { EmptyState } from '@/components/ui';

interface IntelBrief {
  id: string;
  classification: 'TOP_SECRET' | 'SECRET' | 'CONFIDENTIAL' | 'UNCLASSIFIED';
  source: string;
  region: string;
  date: string;
  subject: string;
  summary: string;
  key_judgments: string[];
  confidence: 'high' | 'moderate' | 'low';
  implications: string[];
}

const CLASS_COLORS: Record<string, string> = {
  TOP_SECRET: HUD.red, SECRET: '#ff7a17', CONFIDENTIAL: HUD.amber, UNCLASSIFIED: HUD.green,
};
const CONF_COLORS: Record<string, string> = { high: HUD.green, moderate: HUD.amber, low: HUD.red };

const FALLBACK_BRIEFS: IntelBrief[] = [
  { id: 'INTEL-001', classification: 'TOP_SECRET', source: 'SIGINT/HUMINT', region: 'Indo-Pacific', date: '2024-12-18', subject: 'PLA Naval Buildup Near Taiwan Strait', summary: 'Unusual concentration of PLA Navy assets detected in Fujian Province ports. SIGINT intercepts indicate possible large-scale amphibious exercise.', key_judgments: ['3 PLAN Amphibious Assault Groups repositioned from South Sea Fleet', 'DF-21D TELs detected by satellite moving to coastal positions', 'Communication patterns suggest command-level coordination'], confidence: 'high', implications: ['Recommend elevating INDOPACOM readiness posture', 'Brief allied partners Japan, Australia, Philippines'] },
  { id: 'INTEL-002', classification: 'SECRET', source: 'OSINT/SIGINT', region: 'Europe', date: '2024-12-15', subject: 'Russian Strategic Bomber Surge Activity', summary: 'Russian Long-Range Aviation has conducted unprecedented surge of Tu-95MS and Tu-160 flights near NATO airspace.', key_judgments: ['12 Tu-95MS sorties in 72 hours (3x normal rate)', 'Nuclear-capable Kh-101 cruise missiles observed on pylons', 'Coordinated with Iskander-M deployments to Kaliningrad'], confidence: 'high', implications: ['NATO air policing alert level increased', 'Signal potential nuclear signaling linked to Ukraine negotiations'] },
  { id: 'INTEL-003', classification: 'TOP_SECRET', source: 'HUMINT', region: 'Middle East', date: '2024-12-12', subject: 'Iranian Underground Enrichment Facility', summary: 'HUMINT source reports construction of new centrifuge cascade hall at previously unmapped facility near Natanz complex.', key_judgments: ['New facility estimated 65% complete', 'IR-9 advanced centrifuges being installed', 'Breakout time potentially reduced to less than 2 weeks with full operation'], confidence: 'moderate', implications: ['Recommend satellite tasking for confirmation', 'Brief IAEA Director General through diplomatic channels'] },
  { id: 'INTEL-004', classification: 'SECRET', source: 'SIGINT', region: 'Korean Peninsula', date: '2024-12-10', subject: 'DPRK 7th Nuclear Test Preparations', summary: 'Seismic sensors and satellite imagery indicate possible preparation for nuclear test at Punggye-ri test site.', key_judgments: ['Tunnel 3 portal area shows new excavation activity', 'Support vehicles and equipment detected at site', 'Communication intercepts suggest senior leadership visit'], confidence: 'moderate', implications: ['Coordinate with ROK intelligence services', 'Prepare diplomatic response options'] },
  { id: 'INTEL-005', classification: 'CONFIDENTIAL', source: 'OSINT/GEOINT', region: 'South China Sea', date: '2024-12-08', subject: 'Chinese Artificial Island Expansion', summary: 'Satellite imagery reveals new construction activity on Mischief Reef, including what appears to be hardened aircraft shelters.', key_judgments: ['4 new HAS structures visible in latest imagery', 'Runway extension appears underway (additional 500m)', 'New radar installation detected on Johnson South Reef'], confidence: 'high', implications: ['Update regional partner threat assessments', 'Brief PACOM on implications for FONOPS'] },
  { id: 'INTEL-006', classification: 'TOP_SECRET', source: 'CYBER/SIGINT', region: 'Global', date: '2024-12-05', subject: 'APT Compromise of Allied Communications', summary: 'Evidence of sophisticated state-sponsored compromise of Five Eyes secure communications relay infrastructure.', key_judgments: ['Implant discovered in routing firmware of allied SATCOM terminal', 'Attributed to PRC MSS-affiliated APT with moderate-high confidence', 'Duration of access estimated at 6+ months'], confidence: 'moderate', implications: ['Immediate compartmented assessment of compromise scope', 'Activate backup communication protocols'] },
];

export default function IntelligenceBrief() {
  const [selectedBrief, setSelectedBrief] = useState<IntelBrief | null>(null);
  const { data: briefs, loading, error, apiError, isDemoData } = useApiData<IntelBrief[]>('/api/intel', FALLBACK_BRIEFS);
  const BRIEFS = briefs || FALLBACK_BRIEFS;

  return (
    <div style={{ background: HUD.bg, minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#dadbdf' }}>
      <h1 style={{ color: HUD.red, fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        INTELLIGENCE BRIEF — DAILY DIGEST
      </h1>
      <p style={{ color: '#7d8187', textAlign: 'center', fontSize: 12, marginBottom: 32 }}>Classified threat assessments and strategic intelligence summaries</p>
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      {BRIEFS.length === 0 && !loading && !error ? (
        <EmptyState
          title="No Intelligence Briefs Available"
          description="Classified threat assessments and strategic intelligence summaries will appear as new signals are processed."
        />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {BRIEFS.map((brief) => {
          const isSelected = selectedBrief?.id === brief.id;
          const classColor = CLASS_COLORS[brief.classification];
          return (
            <div
              key={brief.id}
              onClick={() => setSelectedBrief(isSelected ? null : brief)}
              tabIndex={0}
              role="button"
              aria-label={`Intel brief ${brief.id}: ${brief.subject}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedBrief(isSelected ? null : brief);
                }
              }}
              style={{
                background: '#191919', border: `1px solid ${classColor}33`, borderRadius: 8, padding: 16, cursor: 'pointer',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ background: classColor + '33', color: classColor, padding: '2px 8px', borderRadius: 3, fontSize: 11, fontWeight: 'bold', letterSpacing: 1 }}>{brief.classification.replace('_', ' ')}</span>
                  <span style={{ color: '#dadbdf', fontSize: 13, fontWeight: 'bold' }}>{brief.subject}</span>
                </div>
                <span style={{ color: '#7d8187', fontSize: 11 }}>{brief.date}</span>
              </div>
              <div style={{ display: 'flex', gap: 12, marginBottom: 6, fontSize: 11 }}>
                <span style={{ color: '#7d8187' }}>SOURCE: <span style={{ color: HUD.cyan }}>{brief.source}</span></span>
                <span style={{ color: '#7d8187' }}>REGION: <span style={{ color: HUD.amber }}>{brief.region}</span></span>
                <span style={{ color: '#7d8187' }}>CONFIDENCE: <span style={{ color: CONF_COLORS[brief.confidence], fontWeight: 'bold' }}>{brief.confidence.toUpperCase()}</span></span>
              </div>
              <div style={{ color: '#7d8187', fontSize: 11, lineHeight: 1.5 }}>{brief.summary}</div>

              {isSelected && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #ffffff08' }}>
                  <div style={{ color: HUD.amber, fontSize: 11, letterSpacing: 1, marginBottom: 6 }}>KEY JUDGMENTS</div>
                  {brief.key_judgments.map((j, i) => (
                    <div key={i} style={{ color: '#dadbdf', fontSize: 11, padding: '3px 0', paddingLeft: 8 }}>
                      <span style={{ color: HUD.amber }}>▸</span> {i + 1}. {j}
                    </div>
                  ))}
                  <div style={{ color: HUD.red, fontSize: 11, letterSpacing: 1, marginBottom: 6, marginTop: 12 }}>IMPLICATIONS & RECOMMENDATIONS</div>
                  {brief.implications.map((imp, i) => (
                    <div key={i} style={{ color: '#ff7a17', fontSize: 11, padding: '3px 0' }}>▸ {imp}</div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
}
