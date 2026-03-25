'use client'

import React from 'react';
import { ReconFeed, type ReconEntry } from '@/components/ReconFeed';
import { AirDefenseOverlay } from '@/components/AirDefenseOverlay';
import { IntelligenceBrief } from '@/components/IntelligenceBrief';

const reconFeeds = [
  { id: "r1", source: "SATELLITE" as const, timestamp: "2024-03-15T08:00Z", location: "Taiwan Strait", observation: "PLA naval exercise detected — 12 surface combatants and 3 submarine contacts moving southeast from Fujian coast.", confidence: 92, image_available: true, threat_level: "critical" as const },
  { id: "r2", source: "DRONE" as const, timestamp: "2024-03-15T07:45Z", location: "Donbas, Ukraine", observation: "New trench system under construction along T-0504 highway. Estimated battalion-sized defensive position.", confidence: 88, image_available: true, threat_level: "high" as const },
  { id: "r3", source: "SIGINT" as const, timestamp: "2024-03-15T07:30Z", location: "Kaliningrad", observation: "Increased encrypted radio traffic from Baltiysk naval base. Pattern consistent with fleet sortie preparation.", confidence: 75, image_available: false, threat_level: "high" as const },
  { id: "r4", source: "GROUND_SENSOR" as const, timestamp: "2024-03-15T07:15Z", location: "Korean DMZ", observation: "Seismic activity detected near Tunnel #5 area. Possible underground construction or expansion.", confidence: 60, image_available: false, threat_level: "medium" as const },
  { id: "r5", source: "AIRCRAFT" as const, timestamp: "2024-03-15T07:00Z", location: "South China Sea", observation: "P-8A Poseidon detected Chinese submarine surfacing near Mischief Reef. Type 094 SSBN confirmed.", confidence: 95, image_available: true, threat_level: "critical" as const },
  { id: "r6", source: "CYBER" as const, timestamp: "2024-03-15T06:45Z", location: "Tehran, Iran", observation: "Unusual data exfiltration from IRGC C2 network. Possible operational planning documents accessed.", confidence: 65, image_available: false, threat_level: "medium" as const },
  { id: "r7", source: "SATELLITE" as const, timestamp: "2024-03-15T06:30Z", location: "Natanz, Iran", observation: "New construction activity at Natanz underground facility. Earthmoving equipment and concrete trucks observed.", confidence: 90, image_available: true, threat_level: "high" as const },
  { id: "r8", source: "DRONE" as const, timestamp: "2024-03-15T06:15Z", location: "Sahel Region", observation: "Convoy of 8 technicals moving south from Kidal. Armed occupants, likely JNIM militants.", confidence: 82, image_available: true, threat_level: "medium" as const },
  { id: "r9", source: "GROUND_SENSOR" as const, timestamp: "2024-03-15T06:00Z", location: "India-China LAC", observation: "Vehicle movement detected near Depsang Plains. Estimated 15-20 military trucks heading northwest.", confidence: 70, image_available: false, threat_level: "medium" as const },
  { id: "r10", source: "SATELLITE" as const, timestamp: "2024-03-15T05:45Z", location: "Hainan Island", observation: "Two Type 055 destroyers departed Yulin naval base. Course: southeast toward Paracel Islands.", confidence: 94, image_available: true, threat_level: "high" as const },
  { id: "r11", source: "AIRCRAFT" as const, timestamp: "2024-03-15T05:30Z", location: "Baltic Sea", observation: "Russian Su-27 intercepted near Swedish airspace. No weapons lock, departed after NATO scramble.", confidence: 99, image_available: false, threat_level: "low" as const },
  { id: "r12", source: "CYBER" as const, timestamp: "2024-03-15T05:15Z", location: "Moscow, Russia", observation: "GRU Unit 29155 deploying new malware variant targeting NATO logistics networks.", confidence: 55, image_available: false, threat_level: "high" as const },
  { id: "r13", source: "DRONE" as const, timestamp: "2024-03-15T05:00Z", location: "Gaza Strip", observation: "Tunnel shaft opening detected in northern Gaza. Consistent with cross-border tunnel construction.", confidence: 78, image_available: true, threat_level: "medium" as const },
  { id: "r14", source: "SATELLITE" as const, timestamp: "2024-03-15T04:45Z", location: "Plesetsk, Russia", observation: "Transporter-erector-launcher (TEL) movement at Plesetsk cosmodrome. Possible ICBM test preparation.", confidence: 85, image_available: true, threat_level: "critical" as const },
  { id: "r15", source: "GROUND_SENSOR" as const, timestamp: "2024-03-15T04:30Z", location: "Golan Heights", observation: "Iranian militia positions reinforced near Quneitra. Heavy weapons observed including T-72 tanks.", confidence: 72, image_available: false, threat_level: "medium" as const },
  { id: "r16", source: "DRONE" as const, timestamp: "2024-03-15T04:15Z", location: "Strait of Hormuz", observation: "3 IRGC fast-attack craft conducting high-speed drills near Hormuz shipping lane.", confidence: 88, image_available: true, threat_level: "medium" as const },
  { id: "r17", source: "SATELLITE" as const, timestamp: "2024-03-15T04:00Z", location: "Xichang, China", observation: "Launch preparation activity at Xichang satellite center. Possible military satellite deployment.", confidence: 80, image_available: true, threat_level: "low" as const },
  { id: "r18", source: "AIRCRAFT" as const, timestamp: "2024-03-15T03:45Z", location: "Norwegian Sea", observation: "Russian submarine transiting GIUK gap. Oscar-class SSGN heading southwest.", confidence: 70, image_available: false, threat_level: "high" as const },
  { id: "r19", source: "CYBER" as const, timestamp: "2024-03-15T03:30Z", location: "Pyongyang, DPRK", observation: "North Korean state media uploading encrypted files to known intelligence drop servers.", confidence: 50, image_available: false, threat_level: "low" as const },
  { id: "r20", source: "GROUND_SENSOR" as const, timestamp: "2024-03-15T03:15Z", location: "Siachen Glacier", observation: "Acoustic sensors detect helicopter activity at Pakistani Gayari sector post.", confidence: 65, image_available: false, threat_level: "low" as const }
] as ReconEntry[];

const airDefenseSystems = [
  { name: "S-400 Triumph", type: "Long-Range SAM", country: "RUS", lat: 55.7, lng: 37.6, range_km: 400, altitude_ceiling_m: 30000, targets_tracked: 80, missiles_ready: 384, status: "active" as const },
  { name: "S-400 (Hmeimim)", type: "Long-Range SAM", country: "RUS", lat: 35.4, lng: 35.9, range_km: 400, altitude_ceiling_m: 30000, targets_tracked: 40, missiles_ready: 96, status: "active" as const },
  { name: "S-400 (India)", type: "Long-Range SAM", country: "IND", lat: 28.6, lng: 77.2, range_km: 400, altitude_ceiling_m: 30000, targets_tracked: 40, missiles_ready: 96, status: "active" as const },
  { name: "Patriot PAC-3", type: "Long-Range SAM", country: "USA", lat: 24.7, lng: 46.7, range_km: 160, altitude_ceiling_m: 24000, targets_tracked: 50, missiles_ready: 64, status: "active" as const },
  { name: "Patriot (Poland)", type: "Long-Range SAM", country: "USA", lat: 51.1, lng: 17.0, range_km: 160, altitude_ceiling_m: 24000, targets_tracked: 50, missiles_ready: 64, status: "active" as const },
  { name: "Patriot (Japan)", type: "Long-Range SAM", country: "JPN", lat: 35.7, lng: 139.7, range_km: 160, altitude_ceiling_m: 24000, targets_tracked: 50, missiles_ready: 48, status: "active" as const },
  { name: "Iron Dome", type: "Short-Range C-RAM", country: "ISR", lat: 32.0, lng: 34.8, range_km: 70, altitude_ceiling_m: 10000, targets_tracked: 200, missiles_ready: 60, status: "active" as const },
  { name: "THAAD (Korea)", type: "ABM System", country: "USA", lat: 35.9, lng: 128.6, range_km: 200, altitude_ceiling_m: 150000, targets_tracked: 20, missiles_ready: 48, status: "active" as const },
  { name: "THAAD (Guam)", type: "ABM System", country: "USA", lat: 13.5, lng: 144.8, range_km: 200, altitude_ceiling_m: 150000, targets_tracked: 20, missiles_ready: 48, status: "active" as const },
  { name: "HQ-9 (Beijing)", type: "Long-Range SAM", country: "CHN", lat: 39.9, lng: 116.4, range_km: 200, altitude_ceiling_m: 25000, targets_tracked: 50, missiles_ready: 128, status: "active" as const },
  { name: "HQ-9 (Fiery Cross)", type: "Long-Range SAM", country: "CHN", lat: 9.5, lng: 112.9, range_km: 200, altitude_ceiling_m: 25000, targets_tracked: 30, missiles_ready: 32, status: "degraded" as const },
  { name: "S-300 (Tartus)", type: "Long-Range SAM", country: "RUS", lat: 34.9, lng: 35.9, range_km: 300, altitude_ceiling_m: 27000, targets_tracked: 36, missiles_ready: 48, status: "degraded" as const }
];

const taiwanBrief = {
  classification: "TOP SECRET//SCI",
  date: "152300Z MAR 2024",
  theater: "TAIWAN STRAIT / WESTERN PACIFIC",
  situation: {
    friendly_forces: "US 7th Fleet (CVN-76 Reagan CSG) operating in Philippine Sea. JSDF maritime forces on heightened alert. ROCAF at DEFCON-3 equivalent. 2x USAF bomber task forces on Guam.",
    enemy_forces: "PLA Eastern Theater Command conducting Exercise 'Joint Sword-24C'. 42 PLAN vessels including 2x Type 055 destroyers, 1x Type 003 carrier (Fujian). PLAAF generating 200+ sorties/day across strait median line. PLARF DF-21D TELs dispersed along Fujian coast.",
    terrain_weather: "Taiwan Strait: 180km width, shallow continental shelf. Current weather: NE monsoon, sea state 3-4, visibility 8km. Cloud ceiling 2000m. Favorable for amphibious ops window closes in 6 weeks."
  },
  assessment: {
    enemy_intent: "PLA seeks to establish coercive deterrence capability while testing ROCAF/USN response times. Current exercise exceeds previous Median Line violations in scale and duration.",
    enemy_capability: "PLA has assembled sufficient naval/air/missile forces for a blockade operation. Full amphibious invasion capability requires additional 30-60 days of force generation and sealift assembly.",
    most_likely_course_of_action: "PLA will continue escalatory exercises through April, conduct live-fire drills near Kinmen, and practice blockade procedures. De-escalation likely after demonstrating capability, unless provoked.",
    most_dangerous_course_of_action: "Surprise seizure of Kinmen/Matsu offshore islands as fait accompli, coupled with A2/AD bubble preventing US intervention. Would establish new status quo without full-scale invasion.",
    confidence: "moderate" as const
  },
  collection_sources: [
    { type: "SIGINT" as const, reliability: "B" as const, summary: "Intercepted PLA Eastern Theater Command orders indicating exercise extension through April 15. Communications discipline has tightened significantly." },
    { type: "IMINT" as const, reliability: "A" as const, summary: "Satellite imagery confirms 42 PLAN vessels in exercise area. 6 LST/LPDs observed at Xiamen — anomalous for routine exercises." },
    { type: "HUMINT" as const, reliability: "C" as const, summary: "Agent reports PLA Marine Corps units in Fujian have been issued cold-weather gear despite spring temperatures. Possible deception or preparation for extended deployment." },
    { type: "OSINT" as const, reliability: "B" as const, summary: "Chinese state media rhetoric has shifted from 'reunification' to 'liberation' language in editorial guidance. Historical pattern precedes escalatory actions." },
    { type: "MASINT" as const, reliability: "A" as const, summary: "Infrasound and seismic monitoring confirms increased missile fueling activity at 3 PLARF bases in Fujian and Jiangxi provinces." }
  ],
  recommendations: [
    "Surge ISR assets to maintain 24/7 coverage of PLAN assembly areas and PLARF TEL dispersal zones.",
    "Pre-position additional submarine assets in Philippine Sea to monitor PLAN submarine breakout.",
    "Coordinate with ROCAF to maintain discreet combat air patrols without provoking escalation.",
    "Accelerate delivery of Harpoon CDCM batteries to Taiwan under existing FMS agreement.",
    "Prepare contingency plans for Kinmen/Matsu offshore island scenarios."
  ]
};

export default function ReconPage() {
  return (
    <div className="min-h-screen bg-[#050508] p-8 space-y-6 font-mono">
      <div className="border-b border-slate-800 pb-6">
        <div className="text-purple-500 text-xs font-bold tracking-[0.3em] mb-2 uppercase">Multi-Source Intelligence</div>
        <h1 className="text-4xl md:text-5xl font-black text-white tracking-tighter uppercase">Reconnaissance & Surveillance</h1>
        <p className="text-slate-500 text-sm mt-2 italic">Global sensor fusion feed with integrated air defense mapping and theater intelligence assessments.</p>
      </div>

      <div className="flex gap-6 h-[calc(100vh-200px)]">
        {/* Left: Recon Feed */}
        <div className="w-[30%] shrink-0">
          <ReconFeed feeds={reconFeeds as ReconEntry[]} />
        </div>

        {/* Right: AD Overlay + Intel Brief */}
        <div className="flex-1 flex flex-col gap-6 overflow-y-auto">
          <AirDefenseOverlay systems={airDefenseSystems} />
          <IntelligenceBrief brief={taiwanBrief} />
        </div>
      </div>
    </div>
  );
}
