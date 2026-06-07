'use client';

import React, { useState } from 'react';
import { formatApiError } from '@/lib/api-errors';
import IntelReport from '@/components/IntelReport';
import { useApiData } from '@/hooks/useApiData';

type Classification = 'UNCLASSIFIED' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET';

const FALLBACK_REPORTS = [
  {
    id: 1,
    title: "PLA Force Posture Assessment — Taiwan Strait",
    classification: "SECRET" as Classification,
    date: "2026-03-23",
    analyst: "INDOPACOM INTEL GRP 4",
    subject_country: "CHINA (PRC)",
    key_judgments: [
      "PLA Navy (PLAN) has increased littoral exercise tempo by 40% year-over-year.",
      "Amphibious readiness indicators suggest a timeline compression."
    ],
    sections: [
      { heading: "Naval Deployments", content: "Observations indicate unusually high sortie rates for Type 052D destroyers. Three carrier strike groups were simultaneously active within the first island chain throughout Q1.", confidence: "HIGH" as const },
      { heading: "Air Space Violations", content: "ADIZ incursions have normalized at 20+ daily, exhausting ROCAF intercept capabilities. New drone formations are testing response times.", confidence: "HIGH" as const }
    ],
    sources: ["SATELLITE COMINT-8", "HUMINT ASSET T-9", "OPEN SOURCE ANALYSIS"]
  },
  {
    id: 2,
    title: "Russian Nuclear Modernization Update",
    classification: "TOP_SECRET" as Classification,
    date: "2026-03-15",
    analyst: "STRATCOM J2",
    subject_country: "RUSSIA",
    key_judgments: [
      "Deployment of Sarmat ICBM is slower than anticipated due to supply chain fractures.",
      "Focus shifted to hypersonic glide vehicles deployment on existing delivery systems."
    ],
    sections: [
      { heading: "Missile Silo Upgrades", content: "Spectral imagery confirms concrete pouring at 3 secondary sites previously thought decommissioned.", confidence: "MEDIUM" as const },
      { heading: "Avangard integration", content: "Two additional regiments suspected to be fully operational with Avangard HGV systems.", confidence: "LOW" as const }
    ],
    sources: ["NRO GEOINT", "DEFECTOR DEBRIEF M-12", "SIGINT INTERCEPTS"]
  },
  {
    id: 3,
    title: "India-Pakistan Border Tension Analysis",
    classification: "CONFIDENTIAL" as Classification,
    date: "2026-03-20",
    analyst: "SA DESK DIR",
    subject_country: "INDIA / PAKISTAN",
    key_judgments: [
      "Skirmishes along the LOC remain localized.",
      "Both state actors are actively suppressing non-state escalation catalysts."
    ],
    sections: [
      { heading: "Artillery Exchanges", content: "Exchanges are limited to 155mm mortars with no heavy armor movement detected over the past 60 days.", confidence: "HIGH" as const }
    ],
    sources: ["OSINT", "MILITARY ATTACHÉ REPORTS"]
  },
  {
    id: 4,
    title: "North Korean Missile Development Timeline",
    classification: "SECRET" as Classification,
    date: "2026-03-10",
    analyst: "PACOM J2",
    subject_country: "NORTH KOREA",
    key_judgments: [
      "Solid-fuel ICBM testing indicates a shift toward rapid-launch capability that reduces current early-warning windows.",
      "Submarine-launched variants (SLBM) testing intensified."
    ],
    sections: [
      { heading: "Test Launch Patterns", content: "Recent lofted trajectories confirm reentry vehicle survivability improvements. Heat signature analysis matches new composite materials.", confidence: "HIGH" as const },
      { heading: "Launch Facilities", content: "Expansion of Sohae Satellite Launching Station includes new underground rail tunnels.", confidence: "MEDIUM" as const }
    ],
    sources: ["RADAR TELEMETRY", "JAPAN MOD SIGINT", "ROK INTELLIGENCE SHARING"]
  },
  {
    id: 5,
    title: "South China Sea Freedom of Navigation Outlook",
    classification: "UNCLASSIFIED" as Classification,
    date: "2026-03-22",
    analyst: "NAVAL WAR COLLEGE",
    subject_country: "SOUTH CHINA SEA",
    key_judgments: [
      "FONOPs are routinely shadowed but direct kinetic interference is avoided.",
      "Militia vessels are increasingly used as blockades to create plausible deniability."
    ],
    sections: [
      { heading: "Coast Guard Harassment", content: "Laser and water cannon use against Philippine resupply vessels continues at Second Thomas Shoal, with new occurrences near Scarborough Shoal.", confidence: "HIGH" as const },
      { heading: "Island Reclamation", content: "No new dredging observed, but radar and surface-to-air missile platforms on existing artificial islands are being upgraded.", confidence: "HIGH" as const }
    ],
    sources: ["PUBLIC NEWS OUTLETS", "MARITIME TRANSPONDER DB", "COMMERCIAL SATELLITE IMAGERY"]
  }
];

const BADGE_COLORS = {
  UNCLASSIFIED: 'bg-accent-breeze/10 text-accent-breeze border-accent-breeze/30',
  CONFIDENTIAL: 'bg-blue-500/10 text-accent-breeze border-hairline',
  SECRET: 'bg-hostile/10 text-hostile border-hostile/30',
  TOP_SECRET: 'bg-accent-sunset/10 text-accent-sunset-soft border-hairline',
};

export default function ReportsPage() {
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const { data: reports, loading, error, apiError, isDemoData } = useApiData('/api/scenarios', FALLBACK_REPORTS);
  const allReports = reports ?? FALLBACK_REPORTS;

  const selectedReport = allReports.find(r => r.id === selectedReportId);

  return (
    <div className="h-screen w-full flex flex-col bg-slate-950 font-mono text-body">
      <head>
         <title>INTELLIGENCE REPORTS | KshetraNetra</title>
      </head>
      
      {/* Top Navigation / Header */}
      <div className="flex justify-between items-center p-4 border-b border-hairline bg-canvas/80 z-20">
        <h1 className="text-xl md:text-2xl font-normal text-accent-breeze tracking-caption-mono-sm uppercase flex items-center gap-4">
          <svg className="w-6 h-6 text-accent-breeze" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          INTELLIGENCE REPORTS
        </h1>
        <div className="text-xs text-body-mid tracking-caption-mono-sm border border-hairline px-3 py-1 bg-canvas rounded">
          {allReports.length} FILES AVAILABLE
        </div>
      </div>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div className="flex-1 overflow-hidden flex relative">
        {/* Left Side: Document List Grid */}
        <div className={`flex flex-col border-r border-hairline overflow-y-auto w-full md:w-[400px] shrink-0 bg-canvas-soft transition-all ${selectedReportId ? 'hidden md:flex' : 'flex'}`}>
          {allReports.map(r => (
            <button key={r.id} onClick={() => setSelectedReportId(r.id)} 
              className={`text-left p-5 hover:bg-canvas-soft border-b border-hairline transition-all text-sm group ${selectedReportId === r.id ? 'bg-cyan-950/20 border-l-[3px] border-l-cyan-500 border-r-4 border-r-transparent' : 'border-l-[3px] border-l-transparent'}`}
            >
              <div className="flex justify-between items-start mb-3">
                <span className={`text-[10px] font-normal px-2 py-0.5 rounded-sm border tracking-caption-mono-sm uppercase ${BADGE_COLORS[r.classification]}`}>
                  {r.classification.replace('_', ' ')}
                </span>
                <span className="text-[10px] text-body-mid tracking-wider font-normal bg-canvas-soft/30 px-2 py-0.5 rounded">{r.date}</span>
              </div>
              <h3 className={`text-base font-normal leading-snug mb-3 pr-4 group-hover:text-accent-breeze transition-colors ${selectedReportId === r.id ? 'text-accent-breeze' : 'text-ink/90'}`}>
                {r.title}
              </h3>
              <p className="text-xs text-body-mid mb-4 line-clamp-2">
                <span className="text-cyan-600 font-normal tracking-caption-mono-sm uppercase mr-2 text-[10px]">JUDGMENT:</span>
                {r.key_judgments[0]}
              </p>
              <div className="text-[10px] text-body flex items-center justify-between uppercase tracking-caption-mono-sm">
                <div className="flex gap-2">
                  <span className="text-ink/20">TRGT:</span>
                  <span className="text-ink/80">{r.subject_country}</span>
                </div>
                <div className="text-cyan-800 font-normal group-hover:text-cyan-600 transition-colors">
                  READ →
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Right Side: Document Viewer Window */}
        <div className={`flex-1 overflow-y-auto bg-slate-800 p-0 md:p-8 flex justify-center scrollbar-thin scrollbar-thumb-white/20 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 to-slate-950 ${!selectedReportId ? 'hidden md:flex items-center' : ''}`}>
          {selectedReport ? (
             <div className="w-full h-full md:h-auto animate-in fade-in zoom-in-95 duration-200">
               {/* Mobile Back Button */}
               <div className="md:hidden sticky top-0 z-50 bg-slate-950 border-b border-hairline p-4 flex justify-between items-center w-full">
                 <button onClick={() => setSelectedReportId(null)} className="flex items-center gap-2 text-accent-breeze uppercase tracking-caption-mono-sm text-xs font-normal hover:text-accent-breeze">
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                   BACK TO REPORTS
                 </button>
                 <span className={`text-[10px] font-normal px-2 py-0.5 rounded-sm border tracking-caption-mono-sm uppercase ${BADGE_COLORS[selectedReport.classification]}`}>
                  {selectedReport.classification.replace('_', ' ')}
                 </span>
               </div>
               
               {/* Ensure padding on mobile matches desktop generally */}
               <div className="w-full max-w-4xl mx-auto p-4 md:p-0 pb-12">
                 <IntelReport report={selectedReport} />
               </div>
             </div>
          ) : (
            <div className="text-ink/20 flex flex-col items-center gap-6">
               <svg className="w-24 h-24 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
               <div className="tracking-caption-mono-sm font-normal uppercase text-sm border border-hairline px-6 py-2 rounded bg-canvas-soft/20">NO FILE SELECTED</div>
               <p className="text-xs tracking-caption-mono-sm uppercase opacity-50">Select a report from the archive to view</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
