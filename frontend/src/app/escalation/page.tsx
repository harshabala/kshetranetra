'use client';

import { HUD } from '@/lib/design-tokens';

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface EscalationStep {
  level: number;
  name: string;
  description: string;
  examples: string[];
  color: string;
  response_options: string[];
}

const FALLBACK_STEPS: EscalationStep[] = [
  { level: 1, name: 'PEACETIME COMPETITION', description: 'Normal diplomatic and economic competition between states', examples: ['Trade negotiations', 'Diplomatic exchanges', 'Intelligence collection', 'Economic sanctions threats'], color: HUD.green, response_options: ['Diplomatic engagement', 'Economic incentives', 'Confidence-building measures'] },
  { level: 2, name: 'POLITICAL CRISIS', description: 'Diplomatic breakdown with increased hostile rhetoric', examples: ['Ambassador recall', 'UN Security Council emergency session', 'Propaganda campaigns', 'Cyber espionage escalation'], color: HUD.cyan, response_options: ['Backchannel communications', 'Third-party mediation', 'Economic sanctions'] },
  { level: 3, name: 'MILITARY POSTURING', description: 'Force repositioning and heightened readiness without direct confrontation', examples: ['Naval fleet movements', 'Troop mobilization to borders', 'Air defense activation', 'DEFCON elevation', 'Military exercises near adversary'], color: HUD.amber, response_options: ['Mirror force posturing', 'Intelligence surge', 'Allied coordination', 'Public signaling'] },
  { level: 4, name: 'GRAY ZONE OPERATIONS', description: 'Actions below the threshold of armed conflict', examples: ['Cyber attacks on critical infrastructure', 'Proxy force activation', 'Maritime militia harassment', 'Electronic warfare jamming', 'Covert sabotage'], color: '#ff7a17', response_options: ['Proportional response', 'Expose operations publicly', 'Strengthen cyber defenses', 'Special operations'] },
  { level: 5, name: 'LIMITED KINETIC ACTION', description: 'Targeted military strikes with limited scope', examples: ['Cruise missile strikes on military targets', 'No-fly zone enforcement', 'Naval blockade', 'Precision strikes on C2 nodes', 'SEAD operations'], color: '#e85d5d', response_options: ['Proportional retaliation', 'Escalation dominance', 'UN ceasefire resolution', 'Alliance activation'] },
  { level: 6, name: 'MAJOR THEATER WAR', description: 'Full-scale conventional military operations across a theater', examples: ['Combined arms offensive', 'Strategic bombing campaign', 'Amphibious invasion', 'Large-scale ground maneuver', 'Theater-wide air superiority'], color: HUD.red, response_options: ['Full mobilization', 'Allied coalition warfare', 'Economic total war', 'Negotiate from strength'] },
  { level: 7, name: 'NUCLEAR THRESHOLD', description: 'Tactical nuclear weapons deployment or imminent nuclear use', examples: ['Tactical nuclear demonstration', 'Nuclear-capable forces on high alert', 'Nuclear submarine deployment to launch positions', 'WMD use by either party'], color: HUD.red, response_options: ['Nuclear deterrence signaling', 'Open direct hotline', 'Seek immediate ceasefire', 'MAD posture'] },
];

export default function EscalationLadder() {
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [currentLevel, setCurrentLevel] = useState(3);
  const { data: stepsData, loading, error, apiError, isDemoData } = useApiData<EscalationStep[]>('/api/active-conflicts', FALLBACK_STEPS);
  const STEPS = stepsData || FALLBACK_STEPS;

  return (
    <PageWrapper title="ESCALATION LADDER" subtitle="KAHN-STYLE ESCALATION FRAMEWORK & CRISIS MANAGEMENT" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex justify-center items-center gap-6 mb-8 p-6 bg-canvas-soft/40 border border-hairline rounded">
          <span className="text-body-mid font-mono text-xs uppercase tracking-caption-mono-sm">Global Threat Index:</span>
          <div className="flex gap-3">
            {[1, 2, 3, 4, 5, 6, 7].map((l) => (
              <button key={l} onClick={() => setCurrentLevel(l)} className={`w-10 h-10 rounded border transition flex items-center justify-center font-normal font-mono ${l <= currentLevel ? 'bg-hostile/10 border-hostile text-hostile' : 'bg-transparent border-hairline text-body-mid'}`}>
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Ladder SVG */}
        <div className="flex justify-center mb-6">
          <svg width="100%" viewBox="0 0 700 520" style={{ maxWidth: 700 }}>
            {STEPS.map((step, i) => {
              const y = (6 - i) * 70 + 20;
              const w = 180 + i * 60;
              const x = (700 - w) / 2;
              const isActive = i + 1 <= currentLevel;
              const isSelected = selectedLevel === i + 1;
              return (
                <g
                  key={i}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedLevel(isSelected ? null : i + 1)}
                  tabIndex={0}
                  role="button"
                  aria-label={`Select level ${step.level}: ${step.name}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedLevel(isSelected ? null : i + 1);
                    }
                  }}
                >
                  <rect x={x} y={y} width={w} height={50} rx={6}
                    fill={isActive ? step.color + '22' : '#191919'}
                    stroke={isSelected ? '#fff' : isActive ? step.color : '#212327'}
                    strokeWidth={isSelected ? 2 : 1}
                  />
                  {isActive && i + 1 === currentLevel && (
                    <rect x={x} y={y} width={w} height={50} rx={6} fill="none" stroke={step.color} strokeWidth={2} opacity={0.5} className="motion-reduce:hidden">
                      <animate attributeName="opacity" values="0.5;0;0.5" dur="2s" repeatCount="indefinite" className="motion-reduce:hidden" />
                    </rect>
                  )}
                  <text x={350} y={y + 20} textAnchor="middle" fill={isActive ? step.color : '#7d8187'} fontSize="11" fontFamily="monospace" fontWeight="bold">
                    LEVEL {step.level}
                  </text>
                  <text x={350} y={y + 35} textAnchor="middle" fill={isActive ? '#dadbdf' : '#363a3f'} fontSize="11" fontFamily="monospace">
                    {step.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Detail panel */}
        {selectedLevel && (
          <div className="bg-canvas-card border border-hairline rounded-sm p-6 max-w-2xl mx-auto" style={{ borderTop: `4px solid ${STEPS[selectedLevel - 1].color}` }}>
            <div className="flex items-center gap-4 mb-4">
              <span className="px-3 py-1 bg-white/5 text-ink font-mono text-xs font-normal rounded">LEVEL {selectedLevel}</span>
              <h3 className="text-xl font-normal text-ink tracking-tight">{STEPS[selectedLevel - 1].name}</h3>
            </div>
            <p className="text-body text-sm leading-relaxed mb-6 italic">{STEPS[selectedLevel - 1].description}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <h4 className="text-[11px] text-body-mid uppercase tracking-caption-mono-sm font-normal leading-none">Typical Indicators</h4>
                <ul className="space-y-2">
                  {STEPS[selectedLevel - 1].examples.map((e, i) => (
                    <li key={i} className="text-[11px] text-body flex items-start gap-2">
                       <span className="text-hostile">•</span> {e}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="text-[11px] text-body-mid uppercase tracking-caption-mono-sm font-normal leading-none">Response Strategies</h4>
                <ul className="space-y-2">
                  {STEPS[selectedLevel - 1].response_options.map((r, i) => (
                    <li key={i} className="text-[11px] text-ink flex items-start gap-2">
                       <span className="text-ink">▸</span> {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
