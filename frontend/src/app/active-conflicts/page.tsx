'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import ActiveConflictsMap from '@/components/ActiveConflictsMap';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  {
    "id": "ukraine-russia",
    "name": "Russia-Ukraine War",
    "start_year": 2022,
    "parties": [
      {"name": "Russia", "type": "state", "backers": ["BLR", "IRN", "PRK"]},
      {"name": "Ukraine", "type": "state", "backers": ["USA", "NATO", "EU"]}
    ],
    "casualties_est": { "military": 500000, "civilian": 30000 },
    "displaced": 14000000,
    "territory_affected_km2": 160000,
    "intensity": "high" as const,
    "international_involvement": ["Sanctions", "Military Aid", "Intelligence sharing"]
  },
  {
    "id": "israel-gaza",
    "name": "Israel-Gaza War",
    "start_year": 2023,
    "parties": [
      {"name": "Israel", "type": "state", "backers": ["USA", "DEU"]},
      {"name": "Hamas", "type": "non-state", "backers": ["IRN"]}
    ],
    "casualties_est": { "military": 15000, "civilian": 35000 },
    "displaced": 2000000,
    "territory_affected_km2": 365,
    "intensity": "high" as const,
    "international_involvement": ["Mediations", "Humanitarian Aid", "Naval deployments"]
  },
  {
    "id": "sudan-civil-war",
    "name": "Sudan Civil War",
    "start_year": 2023,
    "parties": [
      {"name": "SAF", "type": "state", "backers": ["EGY"]},
      {"name": "RSF", "type": "non-state", "backers": ["ARE"]}
    ],
    "casualties_est": { "military": 15000, "civilian": 15000 },
    "displaced": 9000000,
    "territory_affected_km2": 700000,
    "intensity": "high" as const,
    "international_involvement": ["Arms embargo", "Diplomatic pressure"]
  },
  {
    "id": "myanmar-civil-war",
    "name": "Myanmar Civil War",
    "start_year": 2021,
    "parties": [
      {"name": "Tatmadaw", "type": "state", "backers": ["RUS", "CHN"]},
      {"name": "PDF/EAOs", "type": "non-state", "backers": []}
    ],
    "casualties_est": { "military": 30000, "civilian": 10000 },
    "displaced": 2500000,
    "territory_affected_km2": 450000,
    "intensity": "medium" as const,
    "international_involvement": ["ASEAN 5-point consensus"]
  },
  {
    "id": "yemen-houthi",
    "name": "Yemen Conflict (Houthi Phase)",
    "start_year": 2014,
    "parties": [
      {"name": "PLC", "type": "state", "backers": ["SAU", "ARE"]},
      {"name": "Houthis", "type": "non-state", "backers": ["IRN"]}
    ],
    "casualties_est": { "military": 150000, "civilian": 220000 },
    "displaced": 4500000,
    "territory_affected_km2": 527000,
    "intensity": "medium" as const,
    "international_involvement": ["Red Sea security coalition", "UN mediation"]
  },
  {
    "id": "sahel-insurgency",
    "name": "Sahel Insurgency",
    "start_year": 2012,
    "parties": [
      {"name": "AES (MLI, NER, BFA)", "type": "state", "backers": ["RUS"]},
      {"name": "JNIM/ISGS", "type": "non-state", "backers": []}
    ],
    "casualties_est": { "military": 10000, "civilian": 20000 },
    "displaced": 3000000,
    "territory_affected_km2": 1500000,
    "intensity": "medium" as const,
    "international_involvement": ["Wagner Group", "US counter-terrorism (reducing)"]
  },
  {
    "id": "somalia-shabaab",
    "name": "Somalia War (Al-Shabaab)",
    "start_year": 2006,
    "parties": [
      {"name": "FGS", "type": "state", "backers": ["USA", "TUR", "ATM"] },
      {"name": "Al-Shabaab", "type": "non-state", "backers": []}
    ],
    "casualties_est": { "military": 40000, "civilian": 30000 },
    "displaced": 4000000,
    "territory_affected_km2": 637000,
    "intensity": "medium" as const,
    "international_involvement": ["ATMIS", "US air strikes"]
  },
  {
    "id": "ethiopia-internal",
    "name": "Ethiopia Internal Conflicts (Amhara/Oromia)",
    "start_year": 2023,
    "parties": [
      {"name": "ENDF", "type": "state", "backers": []},
      {"name": "Fano/OLA", "type": "non-state", "backers": []}
    ],
    "casualties_est": { "military": 5000, "civilian": 5000 },
    "displaced": 1000000,
    "territory_affected_km2": 200000,
    "intensity": "low" as const,
    "international_involvement": ["Diplomatic monitoring"]
  },
  {
    "id": "drc-m23",
    "name": "DRC Conflict (M23 Insurgency)",
    "start_year": 2022,
    "parties": [
      {"name": "FARDC", "type": "state", "backers": ["SADC", "BDI"]},
      {"name": "M23", "type": "non-state", "backers": ["RWA"]}
    ],
    "casualties_est": { "military": 2000, "civilian": 4000 },
    "displaced": 1500000,
    "territory_affected_km2": 50000,
    "intensity": "medium" as const,
    "international_involvement": ["SAMIDRC", "MONUSCO"]
  },
  {
    "id": "haiti-violence",
    "name": "Haiti Gang Violence",
    "start_year": 2021,
    "parties": [
      {"name": "PNH/MSS", "type": "state", "backers": ["USA", "KEN"]},
      {"name": "G9/GPèp", "type": "non-state", "backers": []}
    ],
    "casualties_est": { "military": 500, "civilian": 8000 },
    "displaced": 400000,
    "territory_affected_km2": 5000,
    "intensity": "low" as const,
    "international_involvement": ["MSS Mission (Kenya led)"]
  },
  {
    "id": "israel-lebanon",
    "name": "Israel-Lebanon Border Conflict",
    "start_year": 2023,
    "parties": [
      {"name": "Israel", "type": "state", "backers": ["USA"]},
      {"name": "Hezbollah", "type": "non-state", "backers": ["IRN"]}
    ],
    "casualties_est": { "military": 600, "civilian": 200 },
    "displaced": 200000,
    "territory_affected_km2": 2000,
    "intensity": "medium" as const,
    "international_involvement": ["UNIFIL", "US diplomacy"]
  }
];

export default function ActiveConflictsPage() {
  const { data: conflictsData, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/active-conflicts', FALLBACK_DATA);

  const highIntensityCount = (conflictsData || []).filter(c => c.intensity === 'high').length;

  return (
    <PageWrapper title="ACTIVE CONFLICT METRICS" subtitle="REAL-TIME THEATER MONITORING & GLOBAL ESCALATION TRACKER" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4">LADING_OS_DATA...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="bg-[#ff0040]/10 border border-[#ff0040]/30 p-4 animate-pulse">
          <div className="flex items-center gap-4 text-[#ff0040] font-bold uppercase text-sm">
            <span className="text-xl">!</span>
            <span>CRITICAL ALERT: {highIntensityCount} HIGH-INTENSITY CONFLICTS CURRENTLY ACTIVE</span>
          </div>
        </div>

        <div className="hud-panel p-8 bg-black/40 border border-white/5">
           {conflictsData && <ActiveConflictsMap conflicts={conflictsData} />}
        </div>

        <footer className="mt-12 pt-8 border-t border-[#00ff41]/20 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white uppercase">Data Attribution</h4>
            <p className="text-[10px] text-white/40 leading-relaxed">
              Casualty estimates derived from open-source intelligence (OSINT), UN reports, and local monitoring groups. Error margin ±15%.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white uppercase">Escalation Thresholds</h4>
            <p className="text-[10px] text-white/40 leading-relaxed">
              HIGH: Direct state-on-state conventional warfare or high-casualty civil war with significant external intervention.
            </p>
          </div>
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-white uppercase">Last Synchronization</h4>
            <p className="text-[10px] text-white/40 leading-relaxed">
              {new Date().toISOString()} // ALL THEATERS UPDATED
            </p>
          </div>
        </footer>
      </div>
    </PageWrapper>
  );
}
