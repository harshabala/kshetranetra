'use client'

import React, { useState } from 'react';

interface EscalationLevel {
  level: number;
  name: string;
  description: string;
  indicators: string[];
  military_actions: string[];
  diplomatic_status: string;
}

interface Props {
  levels: EscalationLevel[];
  currentLevel: number;
}

const DEFCON_MAPPING: Record<number, number> = {
  1: 5,
  2: 4,
  3: 3,
  4: 2,
  5: 1,
  6: 1,
  7: 1,
  8: 1,
  9: 1,
  10: 1,
};

const LEVEL_COLORS = [
  '#00FF88', // 1 - Peaceful
  '#AAFF00', // 2 - Tensions
  '#FFFF00', // 3 - Crisis
  '#FFCC00', // 4 - Mobilization
  '#ff7a17', // 5 - Limited Strikes
  '#FF4400', // 6 - Conventional War
  '#FF0000', // 7 - Theater War
  '#CC0000', // 8 - Strategic Strikes
  '#8800FF', // 9 - Nuclear Threshold
  '#FFFFFF', // 10 - Nuclear Exchange
];

export const EscalationLadder: React.FC<Props> = ({ levels, currentLevel }) => {
  const [expandedLevel, setExpandedLevel] = useState<number | null>(null);

  // Default levels if none provided
  const internalLevels = levels.length > 0 ? levels : [
    { level: 1, name: "Peacetime", description: "Routine military operations and diplomacy", indicators: ["Normal troop rotation", "Standard diplomatic channels"], military_actions: ["Training exercises", "Patrols"], diplomatic_status: "Stable" },
    { level: 2, name: "Tensions", description: "Increase in hostile rhetoric and minor border incidents", indicators: ["Aggressive communication", "Minor incursions"], military_actions: ["Heightened alert", "Intelligence surge"], diplomatic_status: "Challenged" },
    { level: 3, name: "Crisis", description: "High probability of kinetic engagement", indicators: ["Troop buildup", "Recall of ambassadors"], military_actions: ["Forward deployment", "Naval surges"], diplomatic_status: "Strained" },
    { level: 4, name: "Mobilization", description: "Transition to war footing", indicators: ["Full mobilization", "Border closures"], military_actions: ["Reserve activation", "Logistics surge"], diplomatic_status: "Pre-conflict" },
    { level: 5, name: "Limited Strikes", description: "Localized kinetic actions", indicators: ["Precision strikes", "Special ops"], military_actions: ["Air sorties", "Cyber attacks"], diplomatic_status: "Hostile" },
    { level: 6, name: "Conventional War", description: "Large-scale maneuver warfare", indicators: ["Frontline combat", "Supply line targeting"], military_actions: ["Armor advances", "Total air war"], diplomatic_status: "Severed" },
    { level: 7, name: "Theater War", description: "Multi-domain conflict across entire region", indicators: ["Widespread destruction", "Refugee surge"], military_actions: ["Division-level maneuvers"], diplomatic_status: "Interrupted" },
    { level: 8, name: "Strategic Strikes", description: "Targeting of homeland infrastructure", indicators: ["Infrastructure collapse", "C2 targeting"], military_actions: ["Long-range missiles"], diplomatic_status: "War" },
    { level: 9, name: "Nuclear Threshold", description: "Imminent use of tactical nuclear weapons", indicators: ["Warhead mating", "Silo prep"], military_actions: ["Final warnings"], diplomatic_status: "Ultimatum" },
    { level: 10, name: "Nuclear Exchange", description: "Unrestricted nuclear warfare", indicators: ["Launch detected"], military_actions: ["ICBM launches"], diplomatic_status: "Catastrophic" },
  ];

  return (
    <div className="flex flex-col h-full min-h-[600px] w-full bg-canvas text-body font-mono relative p-6 border border-hairline rounded-sm overflow-hidden select-none">
      {/* HUD Background Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-10 bg-[radial-gradient(circle_at_center,_#1a1a2e_0%,_transparent_70%)]" />
      <div className="absolute top-0 right-0 p-4 flex flex-col items-end opacity-40">
        <div className="text-[11px] tracking-caption-mono-sm text-hostile font-normal mb-1 uppercase">Escalation Matrix</div>
        <div className="text-[11px] text-body-mid">REF: HERMAN KAHN MODEL</div>
      </div>

      <div className="flex flex-1 gap-8 z-10">
        {/* Ladder SVG */}
        <div className="relative w-48 flex flex-col-reverse justify-between py-4">
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ filter: 'drop-shadow(0 0 5px rgba(255,0,0,0.2))' }}>
            {/* Connecting Lines */}
            {Array.from({ length: 9 }).map((_, i) => (
              <line 
                key={i}
                x1="40" y1={`${100 - (i * 10) - 5}%`} 
                x2="40" y2={`${100 - ((i + 1) * 10) - 5}%`}
                stroke={currentLevel > i + 1 ? LEVEL_COLORS[i+1] : "#1e293b"}
                strokeWidth="2"
                strokeDasharray={currentLevel === i + 1 ? "4 4" : "0"}
                className={currentLevel === i + 1 ? "animate-[dash_2s_linear_infinite]" : ""}
              />
            ))}
            {/* Direction Arrows */}
            {Array.from({ length: 9 }).map((_, i) => (
              <path 
                key={`arrow-${i}`}
                d={`M 36 ${100 - (i * 10) - 13} L 40 ${100 - (i * 10) - 17} L 44 ${100 - (i * 10) - 13}`}
                fill="none"
                stroke={currentLevel === i + 2 ? LEVEL_COLORS[i+1] : "#1e293b"}
                strokeWidth="2"
                className={currentLevel === i + 2 ? "animate-pulse" : ""}
              />
            ))}
          </svg>

          {internalLevels.map((lvl, index) => {
            const isActive = currentLevel === lvl.level;
            const color = LEVEL_COLORS[lvl.level - 1];
            const defcon = DEFCON_MAPPING[lvl.level] || 5;

            return (
              <div 
                key={lvl.level}
                role="button"
                tabIndex={0}
                aria-expanded={expandedLevel === lvl.level}
                aria-label={`Escalation level ${lvl.level}: ${lvl.name}`}
                onClick={() => setExpandedLevel(expandedLevel === lvl.level ? null : lvl.level)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedLevel(expandedLevel === lvl.level ? null : lvl.level);
                  }
                }}
                className={`relative group cursor-pointer h-[10%] flex items-center gap-4 transition-all duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${isActive ? 'z-20 scale-105' : 'opacity-60 hover:opacity-100'}`}
              >
                {/* Level Marker Bar */}
                <div 
                  className={`w-12 h-2 transition-all duration-500 relative ${isActive ? 'border border-hairline' : 'bg-canvas-mid'}`}
                  style={{ 
                    '--glow': color,
                    backgroundColor: isActive ? color : undefined
                  } as React.CSSProperties}
                >
                  {isActive && (
                    <div className="absolute inset-0 opacity-30" style={{ backgroundColor: color }} />
                  )}
                </div>

                {/* Level Text */}
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-normal opacity-50">LVL {lvl.level.toString().padStart(2, '0')}</span>
                    <span className={`text-xs font-normal uppercase tracking-caption-mono-sm ${isActive ? 'text-ink' : 'text-body-mid'}`}>
                      {lvl.name}
                    </span>
                  </div>
                  {isActive && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] px-1 bg-red-950 text-hostile border border-red-900 rounded font-normal">
                        DEFCON {defcon}
                      </span>
                      <span className="text-[11px] text-hostile/80 animate-pulse">ACTIVE_ENGAGEMENT</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Detail Inspector Area */}
        <div className="flex-1 border-l border-hairline/50 p-6 relative overflow-y-auto">
          {expandedLevel || currentLevel ? (
            <div className="space-y-6 animate-in slide-in-from-right duration-500">
              {/* Header */}
              {(() => {
                const displayLvl = expandedLevel || currentLevel;
                const lvlData = internalLevels.find(l => l.level === displayLvl)!;
                const color = LEVEL_COLORS[displayLvl - 1];
                
                return (
                  <>
                    <div className="border-b border-hairline pb-4">
                      <div className="flex justify-between items-start">
                        <h2 className="text-2xl font-normal uppercase text-ink tracking-tighter">
                          {lvlData.name}
                        </h2>
                        <div 
                          className="px-3 py-1 rounded-sm text-[11px] font-normal"
                          style={{ backgroundColor: color + '22', color: color, border: `1px solid ${color}44` }}
                        >
                          ESCALATION PHASE {displayLvl}
                        </div>
                      </div>
                      <p className="text-sm text-body-mid mt-2 italic">
                        {lvlData.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-canvas-soft border border-hairline rounded">
                        <h3 className="text-[11px] font-normal text-body-mid uppercase mb-3">Observable Indicators</h3>
                        <ul className="space-y-2">
                          {lvlData.indicators.map((ind, i) => (
                            <li key={i} className="text-[11px] text-body flex items-start gap-2">
                              <span className="text-slate-700">▶</span> {ind}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 bg-canvas-soft border border-hairline rounded">
                        <h3 className="text-[11px] font-normal text-body-mid uppercase mb-3">Military Directives</h3>
                        <ul className="space-y-2">
                          {lvlData.military_actions.map((act, i) => (
                            <li key={i} className="text-[11px] text-body flex items-start gap-2">
                              <span style={{ color }}>▪</span> {act}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="p-4 bg-canvas-card/10 border border-blue-900/20 rounded">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-normal text-accent-breeze uppercase">Diplomatic Status</span>
                        <span className="text-xs font-normal text-blue-200">{lvlData.diplomatic_status}</span>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-700 text-center px-12">
              <div className="w-16 h-16 border-2 border-hairline rounded-full flex items-center justify-center mb-4 opacity-20">
                <div className="w-10 h-[2px] bg-slate-800 rotate-45" />
              </div>
              <p className="text-xs italic uppercase tracking-caption-mono-sm">Awaiting tactical data feed...</p>
              <p className="text-[11px] mt-2 opacity-50">Select a ladder level for detailed escalation metrics</p>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes dash {
          to {
            stroke-dashoffset: 8;
          }
        }
      `}</style>
    </div>
  );
};
