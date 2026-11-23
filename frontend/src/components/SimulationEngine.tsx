'use client'

import React, { useState, useCallback, useRef, useEffect } from 'react';

type Phase = 'STANDBY' | 'INITIALIZE' | 'DEPLOY' | 'EXECUTE' | 'ASSESS' | 'COMPLETE';
type EventCategory = 'ENGAGEMENT' | 'MOVEMENT' | 'INTELLIGENCE' | 'LOGISTICS' | 'DIPLOMATIC';

interface SimEvent {
  turn: number;
  category: EventCategory;
  description: string;
  impact_a: number;
  impact_b: number;
}

interface Forces {
  infantry: number;
  armor: number;
  artillery: number;
  air: number;
  naval: number;
}

const EVENT_POOLS: Record<EventCategory, string[]> = {
  ENGAGEMENT: [
    "Enemy contact reported at Grid Alpha-7. Firefight in progress.",
    "Ambush on logistics convoy — QRF dispatched.",
    "Armored engagement at crossroads. Multiple casualties.",
    "Counter-battery fire exchanged along the ridge line.",
    "Close air support requested — enemy armor column spotted.",
    "Sniper team neutralized forward observation post.",
    "IED discovered on MSR Tampa — route cleared by EOD."
  ],
  MOVEMENT: [
    "2nd Brigade advancing to Phase Line Bravo.",
    "Tactical withdrawal to defensive positions ordered.",
    "Flanking maneuver through northern valley underway.",
    "Helicopter assault on Objective Razor initiated.",
    "Mechanized forces crossing river under fire.",
    "Recon element pushed forward 15km ahead of main body."
  ],
  INTELLIGENCE: [
    "SIGINT intercept: enemy requesting reinforcements.",
    "Satellite imagery confirms enemy staging area at Grid Delta-3.",
    "HUMINT asset reports enemy morale deteriorating.",
    "Deception operation launched — false radio traffic broadcast.",
    "Cyber unit compromised enemy C2 network node.",
    "UAV confirms enemy reserve division moving south."
  ],
  LOGISTICS: [
    "Resupply convoy arrived — fuel and ammo replenished.",
    "Main supply route cut by enemy action. Rerouting.",
    "Airdrop of medical supplies to forward positions successful.",
    "Vehicle breakdown rate increasing — spare parts critical.",
    "FOB water purification unit operational.",
    "Emergency ammunition resupply via CH-47 completed."
  ],
  DIPLOMATIC: [
    "Ceasefire proposal received from adversary command.",
    "Allied nation pledges additional battalion to coalition.",
    "UN Security Council emergency session convened.",
    "Escalation warning: enemy nuclear forces on increased alert.",
    "Neutral nation opens airspace for humanitarian corridor.",
    "International pressure mounting for de-escalation."
  ]
};

const PHASE_WEIGHTS: Record<string, Record<EventCategory, number>> = {
  early:  { ENGAGEMENT: 2, MOVEMENT: 4, INTELLIGENCE: 3, LOGISTICS: 2, DIPLOMATIC: 1 },
  mid:    { ENGAGEMENT: 4, MOVEMENT: 2, INTELLIGENCE: 2, LOGISTICS: 3, DIPLOMATIC: 1 },
  late:   { ENGAGEMENT: 5, MOVEMENT: 1, INTELLIGENCE: 1, LOGISTICS: 2, DIPLOMATIC: 3 }
};

const initForces = (): Forces => ({ infantry: 100, armor: 100, artillery: 100, air: 100, naval: 100 });
const totalStrength = (f: Forces) => (f.infantry + f.armor + f.artillery + f.air + f.naval) / 5;

export const SimulationEngine: React.FC = () => {
  const [phase, setPhase] = useState<Phase>('STANDBY');
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [maxTurns] = useState(20);
  const [speed, setSpeed] = useState(1);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [forcesA, setForcesA] = useState<Forces>(initForces());
  const [forcesB, setForcesB] = useState<Forces>(initForces());
  const [outcome, setOutcome] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const strengthA = totalStrength(forcesA);
  const strengthB = totalStrength(forcesB);

  const getPhaseWeights = useCallback((turn: number) => {
    if (turn <= 6) return PHASE_WEIGHTS.early;
    if (turn <= 14) return PHASE_WEIGHTS.mid;
    return PHASE_WEIGHTS.late;
  }, []);

  const weightedRandom = useCallback((weights: Record<EventCategory, number>): EventCategory => {
    const entries = Object.entries(weights) as [EventCategory, number][];
    const total = entries.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * total;
    for (const [cat, w] of entries) {
      r -= w;
      if (r <= 0) return cat;
    }
    return 'ENGAGEMENT';
  }, []);

  const generateEvent = useCallback((turn: number): SimEvent => {
    const weights = getPhaseWeights(turn);
    const category = weightedRandom(weights);
    const pool = EVENT_POOLS[category];
    const description = pool[Math.floor(Math.random() * pool.length)];
    let impact_a = 0, impact_b = 0;

    if (category === 'ENGAGEMENT') {
      const branches = ['infantry', 'armor', 'artillery', 'air', 'naval'] as const;
      const branch = branches[Math.floor(Math.random() * branches.length)];
      const loss = 2 + Math.floor(Math.random() * 7);
      if (Math.random() > 0.5) {
        impact_a = -loss;
      } else {
        impact_b = -loss;
      }
    }
    return { turn, category, description, impact_a, impact_b };
  }, [getPhaseWeights, weightedRandom]);

  const applyAttrition = useCallback((forces: Forces, impact: number): Forces => {
    if (impact >= 0) return forces;
    const branches = ['infantry', 'armor', 'artillery', 'air', 'naval'] as const;
    const branch = branches[Math.floor(Math.random() * branches.length)];
    return { ...forces, [branch]: Math.max(0, forces[branch] + impact) };
  }, []);

  const checkVictory = useCallback((sA: number, sB: number, turn: number): string | null => {
    if (sA < 30) return "SIDE B — DECISIVE VICTORY";
    if (sB < 30) return "SIDE A — DECISIVE VICTORY";
    if (sA < 50) return "SIDE B — TACTICAL VICTORY";
    if (sB < 50) return "SIDE A — TACTICAL VICTORY";
    if (turn >= maxTurns) return "STALEMATE — NO DECISIVE OUTCOME";
    return null;
  }, [maxTurns]);

  const executeTurn = useCallback(() => {
    setCurrentTurn(prev => {
      const nextTurn = prev + 1;
      const numEvents = 2 + Math.floor(Math.random() * 2);
      const newEvents: SimEvent[] = [];
      let newA = { ...forcesA };
      let newB = { ...forcesB };

      for (let i = 0; i < numEvents; i++) {
        const ev = generateEvent(nextTurn);
        newEvents.push(ev);
        newA = applyAttrition(newA, ev.impact_a);
        newB = applyAttrition(newB, ev.impact_b);
      }

      setForcesA(newA);
      setForcesB(newB);
      setEvents(e => [...newEvents, ...e]);

      const sA = totalStrength(newA);
      const sB = totalStrength(newB);
      const result = checkVictory(sA, sB, nextTurn);
      if (result) {
        setOutcome(result);
        setIsRunning(false);
        setPhase('COMPLETE');
      }
      return nextTurn;
    });
  }, [forcesA, forcesB, generateEvent, applyAttrition, checkVictory]);

  useEffect(() => {
    if (isRunning && !isPaused && !outcome) {
      const delay = 2000 / speed;
      timerRef.current = setTimeout(executeTurn, delay);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [isRunning, isPaused, currentTurn, speed, outcome, executeTurn]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0;
  }, [events]);

  const handleInit = () => { setPhase('INITIALIZE'); setForcesA(initForces()); setForcesB(initForces()); setEvents([]); setCurrentTurn(0); setOutcome(null); };
  const handleDeploy = () => { setPhase('DEPLOY'); };
  const handleExecute = () => { setPhase('EXECUTE'); setIsRunning(true); setIsPaused(false); };

  const CAT_COLORS: Record<EventCategory, string> = {
    ENGAGEMENT: 'text-hostile border-red-900 bg-canvas-soft',
    MOVEMENT: 'text-accent-breeze border-blue-900 bg-canvas-soft/20',
    INTELLIGENCE: 'text-purple-400 border-purple-900 bg-purple-950/20',
    LOGISTICS: 'text-accent-sunset-soft border-amber-900 bg-canvas-soft',
    DIPLOMATIC: 'text-accent-breeze border-cyan-900 bg-cyan-950/20'
  };

  return (
    <div className="w-full min-h-[600px] bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden flex flex-col">
      {/* Top Status Bar */}
      <div className="p-4 bg-canvas-soft border-b border-hairline flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[11px] text-body-mid font-normal uppercase">Phase</span>
            <span className={`text-sm font-normal uppercase tracking-caption-mono-sm ${phase === 'COMPLETE' ? 'text-accent-breeze' : 'text-ink'}`}>{phase}</span>
          </div>
          <div className="h-8 w-[1px] bg-slate-800" />
          <div className="flex flex-col">
            <span className="text-[11px] text-body-mid font-normal uppercase">Turn</span>
            <span className="text-sm font-normal text-ink">{currentTurn} / {maxTurns}</span>
          </div>
          <div className="h-8 w-[1px] bg-slate-800" />
          <div className="flex flex-col">
            <span className="text-[11px] text-body-mid font-normal uppercase">Speed</span>
            <div className="flex gap-1">
              {[1, 2, 4].map(s => (
                <button key={s} onClick={() => setSpeed(s)}
                  className={`px-2 py-0.5 text-[11px] font-normal border rounded ${speed === s ? 'bg-canvas-soft border-cyan-600 text-accent-breeze' : 'border-hairline text-body-mid'}`}
                >{s}x</button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {phase === 'STANDBY' && <PhaseBtn label="INITIALIZE" onClick={handleInit} color="blue" />}
          {phase === 'INITIALIZE' && <PhaseBtn label="DEPLOY FORCES" onClick={handleDeploy} color="amber" />}
          {phase === 'DEPLOY' && <PhaseBtn label="EXECUTE" onClick={handleExecute} color="red" />}
          {phase === 'EXECUTE' && !outcome && (
            <PhaseBtn label={isPaused ? "RESUME" : "PAUSE"} onClick={() => setIsPaused(!isPaused)} color="amber" />
          )}
          {(phase === 'COMPLETE' || outcome) && <PhaseBtn label="RESET" onClick={handleInit} color="blue" />}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Force Strength Panel */}
        <div className="w-72 p-4 border-r border-hairline flex flex-col gap-6 shrink-0">
          <ForcePanel label="SIDE A — BLUE FORCE" forces={forcesA} color="blue" />
          <div className="h-[1px] bg-slate-800" />
          <ForcePanel label="SIDE B — RED FORCE" forces={forcesB} color="red" />

          {outcome && (
            <div className="mt-auto p-4 bg-canvas-card border border-cyan-800 rounded text-center">
              <span className="text-[11px] text-body-mid uppercase font-normal block mb-2">Final Verdict</span>
              <span className="text-sm font-normal text-accent-breeze uppercase">{outcome}</span>
            </div>
          )}
        </div>

        {/* Event Log */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-3 bg-canvas-soft border-b border-hairline flex justify-between items-center shrink-0">
            <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm">Combat Event Log</span>
            <span className="text-[11px] text-slate-700">{events.length} events recorded</span>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto p-4 space-y-2">
            {events.length === 0 && (
              <div className="h-full flex items-center justify-center opacity-20">
                <span className="text-[11px] uppercase font-normal tracking-caption-mono-sm">Awaiting simulation start...</span>
              </div>
            )}
            {events.map((ev, i) => (
              <div key={i} className={`p-3 border rounded flex gap-3 items-start ${CAT_COLORS[ev.category]}`}>
                <div className="flex flex-col items-center shrink-0 w-10">
                  <span className="text-[11px] font-normal opacity-60">T-{ev.turn}</span>
                  <span className="text-[11px] mt-0.5 opacity-40">{ev.category.slice(0, 3)}</span>
                </div>
                <p className="text-[11px] leading-relaxed flex-1">{ev.description}</p>
                {(ev.impact_a !== 0 || ev.impact_b !== 0) && (
                  <span className="text-[11px] font-normal text-hostile shrink-0">
                    {ev.impact_a !== 0 ? `A:${ev.impact_a}%` : `B:${ev.impact_b}%`}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const PhaseBtn: React.FC<{ label: string; onClick: () => void; color: string }> = ({ label, onClick, color }) => {
  const colors: Record<string, string> = {
    blue: 'bg-canvas-card/30 border-blue-700 text-accent-breeze hover:bg-canvas-card/50',
    amber: 'bg-amber-900/30 border-amber-700 text-accent-sunset-soft hover:bg-amber-900/50',
    red: 'bg-canvas-soft border-red-700 text-hostile hover:bg-red-900/50',
  };
  return (
    <button onClick={onClick} className={`px-4 py-1.5 text-[11px] font-normal uppercase tracking-caption-mono-sm border rounded transition-all ${colors[color]}`}>
      {label}
    </button>
  );
};

const ForcePanel: React.FC<{ label: string; forces: Forces; color: string }> = ({ label, forces, color }) => {
  const branches = ['infantry', 'armor', 'artillery', 'air', 'naval'] as const;
  const avg = totalStrength(forces);
  const barColor = color === 'blue' ? 'bg-blue-500' : 'bg-hostile';
  const textColor = color === 'blue' ? 'text-accent-breeze' : 'text-hostile';

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-end">
        <span className={`text-[11px] font-normal uppercase tracking-caption-mono-sm ${textColor}`}>{label}</span>
        <span className={`text-lg font-normal ${avg < 50 ? 'text-hostile' : textColor}`}>{avg.toFixed(0)}%</span>
      </div>
      {branches.map(b => (
        <div key={b} className="space-y-0.5">
          <div className="flex justify-between text-[11px] text-body-mid uppercase font-normal">
            <span>{b}</span><span>{forces[b]}%</span>
          </div>
          <div className="h-1 bg-canvas-card rounded-full overflow-hidden">
            <div className={`h-full ${barColor} transition-all duration-500`} style={{ width: `${forces[b]}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
};
