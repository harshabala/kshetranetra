'use client';

import React, { useState, useEffect } from 'react';
import { BattlefieldView } from './BattlefieldView';

interface BriefingStep {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  points: { title: string; desc: string }[];
}

const BRIEFING_STEPS: BriefingStep[] = [
  {
    title: 'DEFCON Levers & Escalation Dynamics',
    subtitle: 'Strategic Readiness and Nuclear Deterrence Thresholds',
    icon: <svg className="w-5 h-5 text-accent-sunset" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
    points: [
      {
        title: 'DEFCON 5 to DEFCON 1 Scale',
        desc: 'Readiness escalates from normal peacetime posture (DEFCON 5) to armed forces readiness in 15 minutes (DEFCON 2) down to nuclear war imminent (DEFCON 1).'
      },
      {
        title: 'Threshold Constraints',
        desc: 'Higher readiness unlocks strike options but increases geopolitical tension, alliance friction, and opponent preemptive mobilization likelihood.'
      },
      {
        title: 'Nuclear Gates & Deterrence Signaling',
        desc: 'Reaching critical escalation rungs triggers mandatory nuclear authorization gates with strict command authentication protocols.'
      }
    ]
  },
  {
    title: 'Theater Controls & Domain Fusion',
    subtitle: 'Operational Vectors Across Air, Sea, Land, Cyber & Space',
    icon: <svg className="w-5 h-5 text-accent-breeze" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>,
    points: [
      {
        title: 'Multi-Domain Asset Layering',
        desc: 'Toggle reconnaissance satellites, air defense coverage bubbles, maritime chokepoints, and subterranean sensor nets on the tactical map.'
      },
      {
        title: 'Combined Arms Synchronization',
        desc: 'Ground offensives stall without SEAD/DEAD air superiority and electronic warfare disruption of adversary command nodes.'
      },
      {
        title: 'Logistics & Supply Lines',
        desc: 'Cut lines of communication or degraded naval chokepoints reduce front-line unit combat effectiveness within turns.'
      }
    ]
  },
  {
    title: 'Simulation Rules & Adjudication Doctrine',
    subtitle: 'Turn Mechanics, Friction Factors & STANAG Debrief Metrics',
    icon: <svg className="w-5 h-5 text-hostile" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/><polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/><line x1="3" y1="19" x2="5" y2="21"/></svg>,
    points: [
      {
        title: 'Adjudication Engine',
        desc: 'Turn outcomes are calculated using realistic force-to-space ratios, terrain penalties, weather degradation, and fog-of-war stochastic models.'
      },
      {
        title: 'Operational Decisions Deck',
        desc: 'Each turn presents command dilemmas; choices irreversibly consume readiness points and shift adversary AI doctrine.'
      },
      {
        title: 'STANAG Debrief & AAR',
        desc: 'Comprehensive post-conflict dossiers tally friendly vs OPFOR attrition, key inflection points, and doctrinal lessons learned.'
      }
    ]
  }
];

// Inline mock components for the WarRoom panels that may not exist natively
const CasualtyTracker = ({ turns, currentTurn }: { turns: any[], currentTurn: number }) => (
  <div className="h-full flex flex-col p-4">
    <div className="text-xs text-body-mid mb-4 tracking-caption-mono-sm uppercase border-b border-hairline pb-2">Casualty Tracker</div>
    <div className="flex-1 flex flex-col gap-4 font-mono text-sm">
      <div className="bg-canvas-soft border border-hostile/20 p-3">
        <div className="text-hostile font-normal mb-2 tracking-caption-mono-sm text-xs border-b border-hostile/20 pb-1">PLA (CHN)</div>
        <div className="flex justify-between py-1"><span>INFANTRY:</span><span className="text-hostile">-4,2{currentTurn}0</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>ARMOR:</span><span className="text-hostile">-{100 + currentTurn * 12}</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>AIR:</span><span className="text-hostile">-{20 + currentTurn * 3}</span></div>
      </div>
      
      <div className="bg-canvas-soft/20 border border-hairline p-3">
        <div className="text-accent-breeze font-normal mb-2 tracking-caption-mono-sm text-xs border-b border-hairline pb-1">COALITION (USA, JPN, TWN)</div>
        <div className="flex justify-between py-1"><span>INFANTRY:</span><span className="text-blue-300">-1,8{currentTurn}0</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>ARMOR:</span><span className="text-blue-300">-{50 + currentTurn * 5}</span></div>
        <div className="flex justify-between py-1 border-t border-hairline"><span>AIR:</span><span className="text-blue-300">-{10 + currentTurn * 2}</span></div>
      </div>
    </div>
  </div>
);

const TurnTimeline = ({ turns, currentTurn }: { turns: any[], currentTurn: number }) => (
  <div className="flex-1 px-4 py-2 flex flex-col justify-center">
    <div className="text-xs text-body-mid mb-2 tracking-caption-mono-sm uppercase">Timeline Progression</div>
    <div className="flex items-center gap-1">
      {turns.map((t, i) => {
        const turnNum = i + 1;
        const isPast = turnNum < currentTurn;
        const isCurrent = turnNum === currentTurn;
        const isFuture = turnNum > currentTurn;
        
        return (
          <div 
            key={i} 
            className={`h-8 flex-1 flex items-center justify-center text-xs border transition-colors ${ isPast ? 'bg-canvas-soft border-hairline text-accent-breeze/50' : isCurrent ? 'bg-accent-breeze/20 border-accent-breeze text-accent-breeze border border-hairline' : 'bg-canvas-soft/20 border-hairline text-ink/20' }`}
          >
            T{turnNum.toString().padStart(2, '0')}
          </div>
        );
      })}
    </div>
  </div>
);

interface WarRoomProps {
  scenario: any;
  turns: any[];
  currentTurn: number;
}

export default function WarRoom({ scenario, turns, currentTurn }: WarRoomProps) {
  const [showBriefing, setShowBriefing] = useState(false);
  const [briefingStep, setBriefingStep] = useState(0);

  useEffect(() => {
    if (!showBriefing) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowBriefing(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showBriefing]);

  // We use currentTurn - 1 as index for 0-indexed arrays, safely default to empty events if uninitialized
  const turnIndex = Math.max(0, currentTurn - 1);
  const currentEvents = turns[turnIndex]?.events || [];

  return (
    <div className="flex flex-col h-full w-full bg-slate-950 text-body font-mono">
      {/* Top bar */}
      <div className="flex justify-between items-center p-3 border-b border-hairline bg-canvas text-sm shrink-0">
        <div className="font-normal text-accent-breeze tracking-caption-mono-sm uppercase flex items-center gap-3">
          <div className="w-2 h-2 bg-accent-breeze animate-pulse motion-reduce:hidden" />
          {scenario.title || 'UNKNOWN SCENARIO'}
        </div>
        <div className="flex items-center gap-6">
          <button
            onClick={() => { setBriefingStep(0); setShowBriefing(true); }}
            className="px-2.5 py-1 text-[11px] font-mono uppercase tracking-caption-mono-sm rounded-pill border border-accent-breeze/30 text-accent-breeze hover:bg-accent-breeze/10 transition-colors flex items-center gap-1.5"
            aria-label="Open Commander's Briefing"
          >
            <span>COMMANDER'S BRIEFING</span>
          </button>
          <div className="text-body-mid flex items-center gap-6 text-xs uppercase tracking-caption-mono-sm">
            <div><span className="text-ink/20 mr-2">TERRAIN</span><span className="text-ink/80">{scenario.terrain || 'N/A'}</span></div>
            <div><span className="text-ink/20 mr-2">WEATHER</span><span className="text-ink/80">{scenario.weather || 'N/A'}</span></div>
            <div><span className="text-ink/20 mr-2">TIME</span><span className="text-ink/80">{scenario.time || 'N/A'}</span></div>
          </div>
        </div>
      </div>

      {/* Main Grid: 3 columns -> Left (30%), Center (40%), Right (30%) */}
      {/* 1fr roughly handles the vertical fill, then bottom takes fixed height */}
      <div className="flex-1 grid grid-cols-10 grid-rows-[1fr_auto] min-h-0 overflow-hidden">
        
        {/* Left Panel - 30% */}
        <div className="col-span-3 border-r border-hairline flex flex-col bg-canvas-soft relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[11px] text-body-mid p-2 border-b border-hairline tracking-caption-mono-sm bg-canvas-soft/60 backdrop-blur uppercase">
            Battlefield View
          </div>
          <div className="flex-1 relative pt-8">
            {/* If BattlefieldView is empty/unconfigured it might just take normal space */}
            <BattlefieldView scenario={{
              title: scenario.title || 'Active Theater',
              terrain: (scenario.terrain?.toLowerCase() as any) || 'desert',
              weather: (scenario.weather?.toLowerCase() as any) || 'clear',
              time_of_day: (scenario.time?.toLowerCase() as any) || 'day',
              forces_a: [],
              forces_b: []
            }} />
          </div>
        </div>

        {/* Center Panel - 40% */}
        <div className="col-span-4 border-r border-hairline flex flex-col bg-canvas-card/60 relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[11px] text-body-mid p-2 border-b border-hairline tracking-caption-mono-sm bg-canvas/80 backdrop-blur uppercase flex justify-between">
            <span>SITREP FEED // TACTICAL INCIDENTS</span>
            <span className="text-accent-breeze/50">OPERATIONAL PHASE {currentTurn.toString().padStart(2, '0')}</span>
          </div>
          <div className="flex-1 overflow-y-auto pt-10 p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10">
            {currentEvents.length === 0 ? (
              <div className="text-ink/20 italic text-center mt-10 text-sm">Awaiting intel...</div>
            ) : (
              currentEvents.map((ev: any, idx: number) => (
                <div key={idx} className={`p-3 border rounded-sm ${ ev.type === 'ENGAGEMENT' ? 'bg-hostile/10 border-hostile/40' : ev.type === 'MOVEMENT' ? 'bg-accent-breeze/10 border-accent-breeze/40' : ev.type === 'INTELLIGENCE' ? 'bg-accent-twilight/10 border-accent-twilight/40' : 'bg-accent-sunset/10 border-accent-sunset/40' }`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-[11px] tracking-caption-mono-sm font-normal uppercase ${ ev.type === 'ENGAGEMENT' ? 'text-hostile' : ev.type === 'MOVEMENT' ? 'text-accent-breeze' : ev.type === 'INTELLIGENCE' ? 'text-accent-breeze' : 'text-accent-sunset' }`}>
                      {ev.type}
                    </span>
                    <span className="text-[11px] text-ink/20">{(Date.now() - idx * 60000).toString().slice(-6)}</span>
                  </div>
                  <div className="text-sm text-ink/80">{ev.description}</div>
                </div>
              ))
            )}
            
            {/* Blinking cursor at bottom of log */}
            <div className="flex items-center gap-2 text-accent-breeze mt-4 opacity-50">
              <span className="text-xs">&gt;</span>
              <span className="w-2 h-4 bg-accent-breeze animate-pulse motion-reduce:hidden" />
            </div>
          </div>
        </div>

        {/* Right Panel - 30% */}
        <div className="col-span-3 flex flex-col bg-canvas-soft relative">
          <div className="absolute top-0 left-0 right-0 z-10 text-[11px] text-body-mid p-2 border-b border-hairline tracking-caption-mono-sm bg-canvas-soft/60 backdrop-blur uppercase">
            Forces & Casualties
          </div>
          <div className="flex-1 overflow-y-auto pt-8">
            <CasualtyTracker turns={turns} currentTurn={currentTurn} />
          </div>
        </div>

        {/* Bottom Timeline */}
        <div className="col-span-10 h-20 border-t border-hairline bg-canvas-soft/60 flex flex-col">
          <TurnTimeline turns={turns} currentTurn={currentTurn} />
        </div>
      </div>

      {/* Commander's Briefing Modal */}
      {showBriefing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="briefing-title"
        >
          <div className="w-full max-w-xl bg-canvas-card border border-hairline rounded-sm p-6 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-hairline pb-4">
              <div className="flex items-center gap-2">
                <span className="text-lg">{BRIEFING_STEPS[briefingStep].icon}</span>
                <div>
                  <div className="text-[11px] font-mono text-accent-breeze tracking-caption-mono-sm uppercase">
                    COMMANDER&apos;S BRIEFING // STEP {briefingStep + 1} OF {BRIEFING_STEPS.length}
                  </div>
                  <h2 id="briefing-title" className="text-base font-normal text-ink uppercase tracking-tight">
                    {BRIEFING_STEPS[briefingStep].title}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setShowBriefing(false)}
                className="text-body-mid hover:text-ink text-sm p-1"
                aria-label="Close Commander's Briefing"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-body-mid font-mono italic">
              {BRIEFING_STEPS[briefingStep].subtitle}
            </p>

            <div className="space-y-4">
              {BRIEFING_STEPS[briefingStep].points.map((pt, i) => (
                <div key={i} className="p-3 bg-canvas-soft border border-hairline rounded-sm space-y-1">
                  <div className="text-xs text-accent-twilight font-normal uppercase tracking-caption-mono-sm flex items-center gap-2">
                    <span className="text-accent-breeze">▸</span> {pt.title}
                  </div>
                  <p className="text-xs text-body leading-relaxed pl-4 font-mono">
                    {pt.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-hairline">
              <div className="flex gap-1.5">
                {BRIEFING_STEPS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setBriefingStep(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-colors ${
                      i === briefingStep ? 'bg-accent-breeze' : 'bg-canvas-mid hover:bg-body-mid'
                    }`}
                    aria-label={`Jump to briefing step ${i + 1}`}
                  />
                ))}
              </div>

              <div className="flex gap-2">
                {briefingStep > 0 && (
                  <button
                    onClick={() => setBriefingStep(briefingStep - 1)}
                    className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-caption-mono-sm rounded-pill border border-hairline text-body-mid hover:text-ink hover:border-white/30 transition-colors"
                  >
                    PREVIOUS
                  </button>
                )}
                {briefingStep < BRIEFING_STEPS.length - 1 ? (
                  <button
                    onClick={() => setBriefingStep(briefingStep + 1)}
                    className="px-4 py-1.5 text-[11px] font-mono uppercase tracking-caption-mono-sm rounded-pill bg-accent-breeze text-black font-normal hover:bg-accent-breeze/90 transition-colors"
                  >
                    NEXT
                  </button>
                ) : (
                  <button
                    onClick={() => setShowBriefing(false)}
                    className="px-4 py-1.5 text-[11px] font-mono uppercase tracking-caption-mono-sm rounded-pill bg-accent-breeze text-black font-normal hover:bg-accent-breeze/90 transition-colors"
                  >
                    ACKNOWLEDGE & PROCEED
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
