'use client'

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import { EventFeed } from '@/components/EventFeed';
import { ThreatAssessment } from '@/components/ThreatAssessment';
import { WorldClock } from '@/components/WorldClock';
import { useApiData } from '@/hooks/useApiData';

const eventsData = require('@/data/seed/geopolitical_events_2024_2025.json') as any[];

const FALLBACK_THREAT_ASSESSMENTS = [
  { region: "Indo-Pacific", overall_threat: "HIGH" as const, conventional: 75, nuclear: 45, cyber: 80, terrorism: 30, economic: 60, trend: "increasing" as const, key_drivers: ["Taiwan Strait exercises", "SCS territorial clashes", "DPRK missile tests"], last_updated: "2025-03-24T00:00:00Z" },
  { region: "Europe", overall_threat: "SEVERE" as const, conventional: 90, nuclear: 60, cyber: 85, terrorism: 40, economic: 70, trend: "stable" as const, key_drivers: ["Ukraine war continuation", "Russian hybrid warfare", "NATO expansion adaptation"], last_updated: "2025-03-24T00:00:00Z" },
  { region: "Middle East", overall_threat: "SEVERE" as const, conventional: 85, nuclear: 55, cyber: 50, terrorism: 75, economic: 65, trend: "increasing" as const, key_drivers: ["Gaza conflict", "Iran-Israel tensions", "Syrian regime collapse"], last_updated: "2025-03-24T00:00:00Z" },
  { region: "Africa", overall_threat: "ELEVATED" as const, conventional: 45, nuclear: 5, cyber: 20, terrorism: 70, economic: 55, trend: "increasing" as const, key_drivers: ["Sudan civil war", "Wagner expansion", "Sahel instability"], last_updated: "2025-03-24T00:00:00Z" },
  { region: "Americas", overall_threat: "GUARDED" as const, conventional: 15, nuclear: 10, cyber: 55, terrorism: 25, economic: 40, trend: "stable" as const, key_drivers: ["Cyber threats", "Drug trafficking", "Venezuela tensions"], last_updated: "2025-03-24T00:00:00Z" },
  { region: "Arctic", overall_threat: "ELEVATED" as const, conventional: 50, nuclear: 35, cyber: 40, terrorism: 5, economic: 30, trend: "increasing" as const, key_drivers: ["Russian Northern Fleet", "NATO Arctic drills", "Resource competition"], last_updated: "2025-03-24T00:00:00Z" }
];

export default function EventsPage() {
  const { data: threatAssessments, loading, error, apiError, isDemoData } = useApiData<typeof FALLBACK_THREAT_ASSESSMENTS>('/api/active-conflicts', FALLBACK_THREAT_ASSESSMENTS);

  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-6 font-mono">
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="border-b border-slate-800 pb-6">
        <div className="text-red-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Situational Awareness</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Global Event Monitor</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Real-time geopolitical event tracking with threat assessment and impact analysis across all theaters.</p>
      </div>

      <div className="flex gap-6 h-[calc(100vh-220px)]">
        {/* Left: Event Feed */}
        <div className="w-[65%]">
          <EventFeed events={eventsData as any} />
        </div>

        {/* Right: Threat + Clock */}
        <div className="w-[35%] flex flex-col gap-4 overflow-y-auto">
          <ThreatAssessment assessments={threatAssessments || FALLBACK_THREAT_ASSESSMENTS} />
          <WorldClock />
        </div>
      </div>
    </div>
  );
}
