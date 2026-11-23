'use client'

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import { MissionPlanner } from '@/components/MissionPlanner';
import { useApiData } from '@/hooks/useApiData';

interface PastMission {
  id: string;
  name: string;
  type: string;
  date: string;
  result: 'SUCCESS' | 'PARTIAL' | 'FAILED';
  assets: string[];
  summary: string;
}

const FALLBACK_MISSIONS: PastMission[] = [
  {
    id: "op1", name: "Operation Crimson Dawn", type: "STRIKE", date: "2024-03-10",
    result: "SUCCESS",
    assets: ["14th Fighter Squadron", "SEAD Task Force Alpha", "552nd ACW (AWACS)"],
    summary: "Precision strike on enemy C2 node at Grid Delta-7. 4x JDAM employed, all targets destroyed. BDA confirms complete neutralization. No friendly losses. SEAD package successfully suppressed SA-17 battery during ingress."
  },
  {
    id: "op2", name: "Operation Silent Vigil", type: "RECONNAISSANCE", date: "2024-03-08",
    result: "SUCCESS",
    assets: ["MQ-9 Reaper Detachment", "552nd ACW (AWACS)"],
    summary: "24-hour ISR coverage of enemy staging area. Collected 47 high-value target identifications. Mapped enemy air defense order of battle across 3 sectors. Intel directly supported subsequent strike planning."
  },
  {
    id: "op3", name: "Operation Iron Convoy", type: "ESCORT", date: "2024-03-05",
    result: "PARTIAL",
    assets: ["22nd Fighter Squadron", "92nd Air Refueling Wing", "62nd Airlift Wing"],
    summary: "Escort mission for humanitarian resupply convoy. 85% of cargo delivered successfully. 1x transport aircraft sustained damage from ground fire and diverted to alternate. Enemy AAA positions not fully suppressed."
  },
  {
    id: "op4", name: "Operation Thunderclap", type: "STRIKE", date: "2024-03-01",
    result: "FAILED",
    assets: ["509th Bomb Wing", "SEAD Task Force Alpha", "14th Fighter Squadron"],
    summary: "Deep strike on hardened bunker complex. Mission aborted due to unexpected S-400 activation not in pre-mission intelligence. 1x aircraft damaged by SA-21 engagement. SEAD package overwhelmed by IADS density. Intel gap identified and remediation ordered."
  },
  {
    id: "op5", name: "Operation Mercy Flight", type: "SEARCH_AND_RESCUE", date: "2024-02-25",
    result: "SUCCESS",
    assets: ["437th Airlift Wing", "22nd Fighter Squadron"],
    summary: "Recovery of downed pilot behind enemy lines. CSAR team inserted via MH-60 under fighter escort. Pilot recovered within 4 hours of ejection. No enemy contact during extraction. Exemplary coordination between CSAR and fighter elements."
  }
];

const RESULT_COLORS: Record<string, string> = {
  SUCCESS: 'text-accent-breeze bg-canvas-soft border-hairline',
  PARTIAL: 'text-accent-sunset-soft bg-canvas-soft border-hairline',
  FAILED: 'text-hostile bg-canvas-soft border-hairline'
};

export default function MissionsPage() {
  const [selectedMission, setSelectedMission] = useState<string | null>(null);
  const { data: missions, loading, error, apiError, isDemoData } = useApiData<PastMission[]>('/api/scenarios', FALLBACK_MISSIONS);
  const pastMissions = missions || FALLBACK_MISSIONS;

  return (
    <div className="min-h-screen bg-canvas p-8 space-y-6 font-mono">
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="border-b border-hairline pb-6">
        <div className="text-accent-sunset text-xs font-normal tracking-caption-mono-sm mb-2 uppercase">Operations Command</div>
        <h1 className="text-4xl md:text-5xl font-normal text-ink tracking-tighter uppercase">Mission Planning Center</h1>
        <p className="text-body-mid text-sm mt-2 italic">Plan, approve, and review air and ground missions with integrated risk assessment and asset management.</p>
      </div>

      <div className="flex gap-8">
        {/* Left: Mission Planner */}
        <div className="w-[60%]">
          <MissionPlanner />
        </div>

        {/* Right: Mission History */}
        <div className="w-[40%] bg-canvas border border-hairline rounded-sm overflow-hidden">
          <div className="p-4 bg-canvas-soft border-b border-hairline">
            <span className="text-[11px] text-body-mid font-normal uppercase tracking-caption-mono-sm">After-Action Reports</span>
            <h3 className="text-lg font-normal text-ink uppercase tracking-tight">Mission History</h3>
          </div>
          <div className="divide-y divide-hairline/50">
            {pastMissions.map(m => (
              <div key={m.id}>
                <button onClick={() => setSelectedMission(selectedMission === m.id ? null : m.id)}
                  className="w-full p-4 text-left hover:bg-canvas-soft transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-xs font-normal text-ink uppercase">{m.name}</span>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-body-mid font-normal">{m.type}</span>
                        <span className="text-[11px] text-body-mid">{m.date}</span>
                      </div>
                    </div>
                    <span className={`text-[11px] font-normal uppercase px-2 py-0.5 border rounded-pill ${RESULT_COLORS[m.result]}`}>
                      {m.result}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {m.assets.map((a, i) => (
                      <span key={i} className="text-[11px] text-body-mid bg-canvas-card px-1.5 py-0.5 rounded">{a}</span>
                    ))}
                  </div>
                </button>
                {selectedMission === m.id && (
                  <div className="px-4 pb-4">
                    <div className="p-3 bg-canvas-soft border border-hairline rounded">
                      <span className="text-[11px] font-normal text-body-mid uppercase block mb-2">After-Action Summary</span>
                      <p className="text-[11px] text-body leading-relaxed">{m.summary}</p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
