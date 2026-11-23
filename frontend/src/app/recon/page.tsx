'use client'

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import { ReconFeed, type ReconEntry } from '@/components/ReconFeed';
import { AirDefenseOverlay } from '@/components/AirDefenseOverlay';
import { IntelligenceBrief } from '@/components/IntelligenceBrief';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = {
  recon_feeds: [],
  air_defense_systems: [],
  theater_briefs: {
    taiwan: {
      classification: "CONFIDENTIAL",
      date: "000000Z MAR 2024",
      theater: "UNKNOWN",
      situation: { friendly_forces: "", enemy_forces: "", terrain_weather: "" },
      assessment: { enemy_intent: "", enemy_capability: "", most_likely_course_of_action: "", most_dangerous_course_of_action: "", confidence: "low" as const },
      collection_sources: [],
      recommendations: []
    }
  }
};

export default function ReconPage() {
  const { data: reconData, loading, error, apiError, isDemoData } = useApiData<any>('/api/recon', FALLBACK_DATA);

  return (
    <PageWrapper title="RECONNAISSANCE & SURVEILLANCE" subtitle="MULTI-SOURCE SENSOR FUSION // AD OVERLAY // THEATER INTELLIGENCE" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-6 pb-20 mt-4">
        {loading && <div className="text-purple-500 animate-pulse font-mono py-2 uppercase text-[11px]">FUSING_SENSOR_ARRAYS...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-[11px]">INTEL_LINK_FAILURE: {error}</div>}

        <div className="flex flex-col xl:flex-row gap-6 h-auto xl:h-[calc(100vh-220px)]">
          {/* Left: Recon Feed */}
          <div className="w-full xl:w-[350px] shrink-0 overflow-hidden hud-panel">
            <ReconFeed feeds={(reconData?.recon_feeds || []) as ReconEntry[]} />
          </div>

          {/* Right: AD Overlay + Intel Brief */}
          <div className="flex-1 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
            <div className="hud-panel p-4">
              <h3 className="text-[11px] font-normal text-body-mid uppercase mb-3 tracking-caption-mono-sm">Active Air Defense Zones</h3>
              <div className="h-[400px]">
                <AirDefenseOverlay systems={reconData?.air_defense_systems || []} />
              </div>
            </div>
            
            <div className="hud-panel">
              <IntelligenceBrief brief={reconData?.theater_briefs?.taiwan || FALLBACK_DATA.theater_briefs.taiwan} />
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
