'use client'

import React from 'react';

interface CampaignData {
  name: string; start_date: string; current_day: number;
  phases: Array<{
    name: string; start_day: number; end_day: number;
    status: 'completed' | 'active' | 'planned';
    objectives: Array<{ name: string; status: 'achieved' | 'in_progress' | 'failed' | 'pending' }>;
  }>;
  resources: { budget_spent_pct: number; casualties_pct: number; equipment_lost_pct: number; territory_gained_km2: number };
  daily_log: Array<{ day: number; entry: string }>;
}

interface Props { campaign: CampaignData; }

const STATUS_ICONS: Record<string, { icon: React.ReactNode; color: string }> = {
  achieved: {
    icon: <svg className="w-3.5 h-3.5 text-accent-breeze shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    color: 'text-accent-breeze',
  },
  in_progress: {
    icon: <svg className="w-3.5 h-3.5 text-accent-breeze shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>,
    color: 'text-accent-breeze',
  },
  failed: {
    icon: <svg className="w-3.5 h-3.5 text-hostile shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>,
    color: 'text-hostile',
  },
  pending: {
    icon: <svg className="w-3.5 h-3.5 text-body-mid shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    color: 'text-body-mid',
  },
};

const PHASE_COLORS: Record<string, string> = {
  completed: '#22c55e', active: '#06b6d4', planned: '#334155',
};

const CircularGauge: React.FC<{ value: number; label: string; color: string; size?: number }> = ({ value, label, color, size = 70 }) => {
  const r = (size - 10) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e293b" strokeWidth="4" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="4"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} />
        <text x={size / 2} y={size / 2 + 1} textAnchor="middle" dominantBaseline="middle"
          fill="#e2e8f0" fontSize="11" fontFamily="monospace" fontWeight="bold">{value}%</text>
      </svg>
      <span className="text-[11px] text-body-mid font-normal uppercase mt-1">{label}</span>
    </div>
  );
};

export const CampaignTracker: React.FC<Props> = ({ campaign }) => {
  const totalDays = campaign.phases.length > 0 ? campaign.phases[campaign.phases.length - 1].end_day : 1;
  const progressPct = Math.round((campaign.current_day / totalDays) * 100);

  const totalObj = campaign.phases.flatMap(p => p.objectives);
  const achieved = totalObj.filter(o => o.status === 'achieved').length;
  const failed = totalObj.filter(o => o.status === 'failed').length;
  const health = failed > achieved ? 'RED' : failed > 0 ? 'AMBER' : 'GREEN';
  const healthColors = { GREEN: 'text-accent-breeze', AMBER: 'text-accent-sunset-soft', RED: 'text-hostile' };

  return (
    <div className="bg-canvas border border-hairline overflow-hidden font-mono">
      {/* Header */}
      <div className="p-4 bg-canvas-soft border-b border-hairline flex items-center justify-between">
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block">Campaign Tracker</span>
          <h3 className="text-sm font-normal text-ink uppercase">{campaign.name}</h3>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <span className="text-[11px] text-body-mid uppercase block">Day</span>
            <span className="text-sm font-normal text-ink">{campaign.current_day}/{totalDays}</span>
          </div>
          <div className="text-center">
            <span className="text-[11px] text-body-mid uppercase block">Progress</span>
            <span className="text-sm font-normal text-accent-breeze">{progressPct}%</span>
          </div>
          <div className="text-center">
            <span className="text-[11px] text-body-mid uppercase block">Health</span>
            <span className={`text-sm font-normal ${healthColors[health]}`}>{health}</span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Gantt Chart */}
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block mb-2">Phase Timeline</span>
          <svg width="100%" height={campaign.phases.length * 32 + 20} viewBox={`0 0 800 ${campaign.phases.length * 32 + 20}`}>
            {/* Day markers */}
            {Array.from({ length: 5 }, (_, i) => {
              const day = Math.round((i / 4) * totalDays);
              const x = (day / totalDays) * 600 + 140;
              return (
                <g key={i}>
                  <line x1={x} y1={0} x2={x} y2={campaign.phases.length * 32 + 10} stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3,3" />
                  <text x={x} y={campaign.phases.length * 32 + 18} textAnchor="middle" fill="#334155" fontSize="11" fontFamily="monospace">D{day}</text>
                </g>
              );
            })}
            {/* Current day marker */}
            <line x1={(campaign.current_day / totalDays) * 600 + 140} y1={0}
              x2={(campaign.current_day / totalDays) * 600 + 140} y2={campaign.phases.length * 32}
              stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="4,2" />

            {campaign.phases.map((phase, i) => {
              const x = (phase.start_day / totalDays) * 600 + 140;
              const w = ((phase.end_day - phase.start_day) / totalDays) * 600;
              const y = i * 32 + 5;
              return (
                <g key={i}>
                  <text x={0} y={y + 14} fill={phase.status === 'active' ? '#06b6d4' : '#64748b'} fontSize="11" fontFamily="monospace" fontWeight="bold">{phase.name}</text>
                  <rect x={x} y={y} width={w} height={20} fill={PHASE_COLORS[phase.status]} opacity={phase.status === 'planned' ? 0.3 : 0.6}
                    stroke={phase.status === 'active' ? '#06b6d4' : 'none'} strokeWidth="1" />
                  <text x={x + w / 2} y={y + 13} textAnchor="middle" fill="#e2e8f0" fontSize="11" fontFamily="monospace" fontWeight="bold">
                    D{phase.start_day}-D{phase.end_day}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Objectives */}
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block mb-2">Phase Objectives</span>
          <div className="space-y-2">
            {campaign.phases.map((phase, i) => (
              <div key={i} className={`p-2 border hud-panel ${phase.status === 'active' ? 'border-cyan-800/50 bg-cyan-950/10' : 'border-hairline'}`}>
                <span className={`text-[11px] font-normal uppercase block mb-1 ${phase.status === 'active' ? 'text-accent-breeze' : 'text-body-mid'}`}>{phase.name}</span>
                <div className="space-y-0.5">
                  {phase.objectives.map((obj, j) => (
                    <div key={j} className="flex items-center gap-2 text-[11px]">
                      <span>{STATUS_ICONS[obj.status].icon}</span>
                      <span className={STATUS_ICONS[obj.status].color}>{obj.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Resource Gauges */}
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block mb-2">Resource Status</span>
          <div className="flex justify-around">
            <CircularGauge value={campaign.resources.budget_spent_pct} label="Budget Spent" color={campaign.resources.budget_spent_pct > 80 ? '#ef4444' : '#3b82f6'} />
            <CircularGauge value={campaign.resources.casualties_pct} label="Casualties" color={campaign.resources.casualties_pct > 30 ? '#ef4444' : '#f59e0b'} />
            <CircularGauge value={campaign.resources.equipment_lost_pct} label="Equipment Lost" color={campaign.resources.equipment_lost_pct > 50 ? '#ef4444' : '#8b5cf6'} />
            <CircularGauge value={Math.min(100, campaign.resources.territory_gained_km2 / 10)} label={`${campaign.resources.territory_gained_km2} km²`} color="#22c55e" />
          </div>
        </div>

        {/* Daily Log */}
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm block mb-2">Daily Log</span>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {campaign.daily_log.slice().reverse().map((entry, i) => (
              <div key={i} className="flex gap-2 text-[11px] p-1.5 bg-canvas-card/20 hud-data">
                <span className="text-cyan-600 font-normal shrink-0 w-8">D{entry.day}</span>
                <span className="text-body">{entry.entry}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
