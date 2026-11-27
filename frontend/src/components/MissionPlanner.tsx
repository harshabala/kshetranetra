'use client'

import React, { useState, useCallback } from 'react';

type MissionType = 'STRIKE' | 'RECONNAISSANCE' | 'PATROL' | 'ESCORT' | 'TRANSPORT' | 'SEARCH_AND_RESCUE';
type MissionPhase = 'INGRESS' | 'APPROACH' | 'TARGET_AREA' | 'EGRESS' | 'RTB';

interface Asset {
  id: string;
  name: string;
  type: string;
  available: boolean;
}

const AVAILABLE_ASSETS: Asset[] = [
  { id: 'fs1', name: '14th Fighter Squadron', type: 'Fighter', available: true },
  { id: 'fs2', name: '22nd Fighter Squadron', type: 'Fighter', available: true },
  { id: 'bw1', name: '509th Bomb Wing', type: 'Bomber', available: true },
  { id: 'bw2', name: '2nd Bomb Wing', type: 'Bomber', available: true },
  { id: 'tk1', name: '92nd Air Refueling Wing', type: 'Tanker', available: true },
  { id: 'tr1', name: '62nd Airlift Wing', type: 'Transport', available: true },
  { id: 'tr2', name: '437th Airlift Wing', type: 'Transport', available: true },
  { id: 'aw1', name: '552nd ACW (AWACS)', type: 'AWACS', available: true },
  { id: 'se1', name: 'SEAD Task Force Alpha', type: 'SEAD', available: true },
  { id: 'uav', name: 'MQ-9 Reaper Detachment', type: 'Recon UAV', available: true }
];

const PHASE_LABELS: Record<MissionPhase, string> = {
  INGRESS: 'Ingress to AO',
  APPROACH: 'Approach Target',
  TARGET_AREA: 'Target Area Ops',
  EGRESS: 'Egress from AO',
  RTB: 'Return to Base'
};

export const MissionPlanner: React.FC = () => {
  const [missionType, setMissionType] = useState<MissionType>('STRIKE');
  const [phases, setPhases] = useState<MissionPhase[]>(['INGRESS', 'APPROACH', 'TARGET_AREA', 'EGRESS', 'RTB']);
  const [assignedAssets, setAssignedAssets] = useState<Set<string>>(new Set());
  const [distance, setDistance] = useState(350);
  const [adDensity, setAdDensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [timeOfDay, setTimeOfDay] = useState<'day' | 'night'>('night');
  const [approved, setApproved] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const toggleAsset = (id: string) => {
    setAssignedAssets(prev => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
    setApproved(false);
  };

  const movePhase = useCallback((from: number, to: number) => {
    setPhases(prev => {
      const n = [...prev];
      const [item] = n.splice(from, 1);
      n.splice(to, 0, item);
      return n;
    });
  }, []);

  // Risk calculation
  const riskScore = (() => {
    let score = 0;
    score += distance > 500 ? 30 : distance > 300 ? 20 : 10;
    score += adDensity === 'high' ? 35 : adDensity === 'medium' ? 20 : 5;
    score += timeOfDay === 'day' ? 15 : 5;
    score += assignedAssets.size < 3 ? 15 : assignedAssets.size < 5 ? 5 : 0;
    if (!assignedAssets.has('se1') && adDensity !== 'low') score += 10;
    return Math.min(100, score);
  })();

  const riskLevel = riskScore > 75 ? 'EXTREME' : riskScore > 50 ? 'HIGH' : riskScore > 25 ? 'MODERATE' : 'LOW';
  const riskColor = riskScore > 75 ? 'text-hostile' : riskScore > 50 ? 'text-hostile' : riskScore > 25 ? 'text-accent-sunset-soft' : 'text-accent-breeze';

  return (
    <div className="w-full bg-canvas text-body font-mono border border-hairline rounded-sm overflow-hidden">
      <div className="p-4 bg-canvas-soft border-b border-hairline flex justify-between items-center">
        <div>
          <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">Operations Center</span>
          <h2 className="text-lg font-normal text-ink uppercase tracking-tight">Mission Planner</h2>
        </div>
        {approved && (
          <span className="text-[11px] font-normal text-accent-breeze uppercase px-3 py-1 border border-green-700 rounded bg-canvas-soft animate-pulse">
            ✓ APPROVED — AWAITING EXECUTION
          </span>
        )}
      </div>

      <div className="flex">
        {/* Left Column */}
        <div className="flex-1 p-6 border-r border-hairline space-y-6">
          {/* Mission Type */}
          <div>
            <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block mb-3">Mission Type</span>
            <div className="grid grid-cols-3 gap-2">
              {(['STRIKE', 'RECONNAISSANCE', 'PATROL', 'ESCORT', 'TRANSPORT', 'SEARCH_AND_RESCUE'] as MissionType[]).map(t => (
                <button key={t} onClick={() => { setMissionType(t); setApproved(false); }}
                  className={`p-2 text-[11px] font-normal uppercase border rounded transition-all ${missionType === t ? 'bg-canvas-soft border-cyan-600 text-accent-breeze' : 'border-hairline text-body-mid hover:text-ink'}`}>
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Phase Timeline */}
          <div>
            <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block mb-3">Phase Timeline (Drag to Reorder)</span>
            <div className="space-y-1">
              {phases.map((phase, i) => (
                <div key={phase}
                  draggable
                  onDragStart={() => setDragIdx(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (dragIdx !== null) movePhase(dragIdx, i); setDragIdx(null); }}
                  className="flex items-center gap-3 p-2 bg-canvas-card/20 border border-hairline rounded cursor-grab hover:border-hairline transition-colors">
                  <span className="text-[11px] text-body-mid font-normal w-4">{i + 1}</span>
                  <div className={`w-2 h-2 rounded-full ${i === 2 ? 'bg-hostile' : 'bg-accent-breeze'}`} />
                  <span className="text-[11px] font-normal text-body uppercase flex-1">{PHASE_LABELS[phase]}</span>
                  <span className="text-[11px] text-slate-700">⋮⋮</span>
                </div>
              ))}
            </div>
          </div>

          {/* Parameters */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <span className="text-[11px] text-body-mid font-normal uppercase block mb-1">Distance (km)</span>
              <input aria-label="Mission distance in kilometers" type="number" value={distance} onChange={e => { setDistance(+e.target.value); setApproved(false); }}
                className="w-full bg-slate-950 border border-hairline text-xs text-ink px-2 py-1 rounded" />
            </div>
            <div>
              <span className="text-[11px] text-body-mid font-normal uppercase block mb-1">AD Density</span>
              <select aria-label="Air defense density" value={adDensity} onChange={e => { setAdDensity(e.target.value as any); setApproved(false); }}
                className="w-full bg-slate-950 border border-hairline text-[11px] text-body px-2 py-1 rounded uppercase font-normal">
                {['low', 'medium', 'high'].map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <span className="text-[11px] text-body-mid font-normal uppercase block mb-1">Time</span>
              <select aria-label="Time of day" value={timeOfDay} onChange={e => { setTimeOfDay(e.target.value as any); setApproved(false); }}
                className="w-full bg-slate-950 border border-hairline text-[11px] text-body px-2 py-1 rounded uppercase font-normal">
                <option value="day">Day</option><option value="night">Night</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="w-80 p-6 space-y-6 shrink-0">
          {/* Asset Assignment */}
          <div>
            <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block mb-3">Asset Assignment</span>
            <div className="space-y-1 max-h-[250px] overflow-y-auto">
              {AVAILABLE_ASSETS.map(asset => (
                <button key={asset.id} onClick={() => toggleAsset(asset.id)}
                  className={`w-full p-2 flex items-center gap-2 border rounded text-left transition-all ${assignedAssets.has(asset.id) ? 'border-cyan-700 bg-cyan-950/20' : 'border-hairline hover:border-hairline'}`}>
                  <div className={`w-3 h-3 border rounded-sm flex items-center justify-center ${assignedAssets.has(asset.id) ? 'bg-cyan-600 border-hairline' : 'border-slate-600'}`}>
                    {assignedAssets.has(asset.id) && <span className="text-[11px] text-ink">✓</span>}
                  </div>
                  <div className="flex-1">
                    <span className="text-[11px] text-body font-normal block">{asset.name}</span>
                    <span className="text-[11px] text-body-mid uppercase">{asset.type}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Risk Assessment */}
          <div className="p-4 bg-canvas-card/20 border border-hairline rounded">
            <span className="text-[11px] font-normal text-body-mid uppercase tracking-caption-mono-sm block mb-3">Risk Assessment</span>
            <div className="flex items-center gap-3 mb-3">
              <div className="flex-1 h-2 bg-canvas-card rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-500 ${riskScore > 75 ? 'bg-hostile' : riskScore > 50 ? 'bg-red-400' : riskScore > 25 ? 'bg-amber-500' : 'bg-accent-breeze'}`}
                  style={{ width: `${riskScore}%` }} />
              </div>
              <span className={`text-sm font-normal uppercase ${riskColor}`}>{riskLevel}</span>
            </div>
            <div className="text-[11px] text-body-mid space-y-1">
              <div>Distance factor: {distance > 500 ? 'HIGH' : distance > 300 ? 'MED' : 'LOW'}</div>
              <div>AD threat: {adDensity.toUpperCase()}</div>
              <div>Time advantage: {timeOfDay === 'night' ? 'YES' : 'NO'}</div>
              <div>Assets assigned: {assignedAssets.size}</div>
            </div>
          </div>

          {/* Approve Button */}
          {!approved && (
            <button onClick={() => setApproved(true)}
              className="w-full py-3 bg-green-900/20 border-2 border-green-700 text-accent-breeze font-normal text-[11px] uppercase tracking-caption-mono-sm rounded hover:bg-canvas-soft transition-all">
              ✓ Approve Mission
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
