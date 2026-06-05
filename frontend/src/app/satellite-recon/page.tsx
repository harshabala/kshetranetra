'use client'

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';
import { ReconFeed } from '@/components/ReconFeed';
import { AirDefenseOverlay } from '@/components/AirDefenseOverlay';
import { IntelligenceBrief } from '@/components/IntelligenceBrief';

const FALLBACK_RECON_FEEDS = [
  { id: "r1", source: "SATELLITE" as const, timestamp: "2024-03-15T08:00Z", location: "Taiwan Strait", observation: "PLA naval exercise detected — 12 surface combatants and 3 submarine contacts moving southeast from Fujian coast.", confidence: 92, image_available: true, threat_level: "critical" as const },
  { id: "r2", source: "DRONE" as const, timestamp: "2024-03-15T07:45Z", location: "Donbas, Ukraine", observation: "New trench system under construction along T-0504 highway. Estimated battalion-sized defensive position.", confidence: 88, image_available: true, threat_level: "high" as const },
  { id: "r3", source: "SIGINT" as const, timestamp: "2024-03-15T07:30Z", location: "Kaliningrad", observation: "Increased encrypted radio traffic from Baltiysk naval base. Pattern consistent with fleet sortie preparation.", confidence: 75, image_available: false, threat_level: "high" as const },
  { id: "r4", source: "GROUND_SENSOR" as const, timestamp: "2024-03-15T07:15Z", location: "Korean DMZ", observation: "Seismic activity detected near Tunnel #5 area. Possible underground construction or expansion.", confidence: 60, image_available: false, threat_level: "medium" as const },
  { id: "r5", source: "AIRCRAFT" as const, timestamp: "2024-03-15T07:00Z", location: "South China Sea", observation: "P-8A Poseidon detected Chinese submarine surfacing near Mischief Reef. Type 094 SSBN confirmed.", confidence: 95, image_available: true, threat_level: "critical" as const },
];

const FALLBACK_AIR_DEFENSE = [
  { name: "S-400 Triumph", type: "Long-Range SAM", country: "RUS", lat: 55.7, lng: 37.6, range_km: 400, altitude_ceiling_m: 30000, targets_tracked: 80, missiles_ready: 384, status: "active" as const },
  { name: "Patriot PAC-3", type: "Long-Range SAM", country: "USA", lat: 24.7, lng: 46.7, range_km: 160, altitude_ceiling_m: 24000, targets_tracked: 50, missiles_ready: 64, status: "active" as const },
  { name: "Iron Dome", type: "Short-Range C-RAM", country: "ISR", lat: 32.0, lng: 34.8, range_km: 70, altitude_ceiling_m: 10000, targets_tracked: 200, missiles_ready: 60, status: "active" as const },
];

const FALLBACK_BRIEF = {
  classification: "TOP SECRET//SCI",
  date: "152300Z MAR 2024",
  theater: "TAIWAN STRAIT / WESTERN PACIFIC",
  situation: {
    friendly_forces: "US 7th Fleet CSG operating in Philippine Sea. JSDF maritime forces on heightened alert.",
    enemy_forces: "PLA Eastern Theater Command conducting Exercise 'Joint Sword-24C'. 42 PLAN vessels detected.",
    terrain_weather: "Taiwan Strait: 180km width. Current weather: NE monsoon, sea state 3-4."
  },
  assessment: {
    enemy_intent: "PLA seeks to establish coercive deterrence capability while testing ROCAF/USN response times.",
    enemy_capability: "PLA has assembled sufficient naval/air/missile forces for a blockade operation.",
    most_likely_course_of_action: "PLA will continue escalatory exercises through April.",
    most_dangerous_course_of_action: "Surprise seizure of offshore islands.",
    confidence: "moderate" as const
  },
  collection_sources: [
    { type: "SIGINT" as const, reliability: "B" as const, summary: "Intercepted PLA Eastern Theater Command orders indicating exercise extension." },
    { type: "IMINT" as const, reliability: "A" as const, summary: "Satellite imagery confirms 42 PLAN vessels in exercise area." }
  ],
  recommendations: [
    "Surge ISR assets to maintain 24/7 coverage of assembly areas.",
    "Coordinate with ROCAF to maintain discreet combat air patrols."
  ]
};

const FALLBACK_SATELLITES = { reconFeeds: FALLBACK_RECON_FEEDS, airDefenseSystems: FALLBACK_AIR_DEFENSE, brief: FALLBACK_BRIEF };

export default function SatelliteReconPage() {
  const { data: satData, loading, error, apiError, isDemoData } = useApiData('/api/satellites', FALLBACK_SATELLITES);
  const reconFeeds = satData?.reconFeeds || FALLBACK_RECON_FEEDS;
  const airDefenseSystems = satData?.airDefenseSystems || FALLBACK_AIR_DEFENSE;
  const taiwanBrief = satData?.brief || FALLBACK_BRIEF;

  return (
    <PageWrapper title="RECONNAISSANCE & SURVEILLANCE" subtitle="NRO/COMMERCIAL IMAGERY FEEDS & SENSOR FUSION" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="w-full lg:w-[400px] shrink-0">
             <ReconFeed feeds={reconFeeds as any} />
          </div>
          <div className="flex-1 space-y-8">
             <AirDefenseOverlay systems={airDefenseSystems} />
             <IntelligenceBrief brief={taiwanBrief as any} />
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
