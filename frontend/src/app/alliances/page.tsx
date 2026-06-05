'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  {
    "id": "nato",
    "name": "North Atlantic Treaty Organization",
    "status": "Enhanced Readiness",
    "article_5_status": "Inactive",
    "members": 32,
    "primary_threat": "Eastern Flank Stability",
    "drill_name": "Steadfast Defender 24"
  },
  {
    "id": "sco",
    "name": "Shanghai Cooperation Organization",
    "status": "Strategic Coordination",
    "article_5_status": "N/A",
    "members": 9,
    "primary_threat": "Regional Non-Polarity",
    "drill_name": "Peace Mission 24"
  },
  {
    "id": "aukus",
    "name": "Australia-UK-US",
    "status": "Technology Integration",
    "article_5_status": "N/A",
    "members": 3,
    "primary_threat": "Indo-Pacific Transit",
    "drill_name": "Pillar II Sync"
  },
  {
    "id": "brics_plus",
    "name": "BRICS+",
    "status": "Economic Alignment",
    "article_5_status": "N/A",
    "members": 11,
    "primary_threat": "Monetary Hegemony",
    "drill_name": "Joint Finance Grid"
  }
];

export default function AlliancesPage() {
  const { data: alliancesData, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/alliances-data', FALLBACK_DATA);

  return (
    <PageWrapper title="GLOBAL ALLIANCES" subtitle="MULTI-LATERAL BLOC TRACKING // STRATEGIC COHESION ANALYSIS" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-[#00ff41] animate-pulse font-mono py-4 px-4">LADING_BLOC_INTEL...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div className="max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(alliancesData || []).map((alliance) => (
            <div key={alliance.id} className="p-5 border border-white/5 bg-[#111] space-y-4 hover:border-[#00ff41]/30 transition-all">
              <div className="flex justify-between items-start">
                <span className="text-[9px] text-white/30 font-black tracking-widest">{alliance.id.toUpperCase()}</span>
                <div className={`h-1.5 w-1.5 rounded-full ${alliance.status.includes('Enhanced') ? 'bg-[#ff0040] animate-pulse' : 'bg-[#00ff41]'}`} />
              </div>
              <div className="space-y-1">
                <div className="text-xl font-black text-white italic tracking-tighter leading-tight">{alliance.name}</div>
                <div className="text-[10px] text-[#00ff41] font-bold">{alliance.status}</div>
              </div>
              <div className="pt-4 border-t border-white/5 space-y-2">
                <div className="flex justify-between text-[9px] text-white/40">
                  <span>Signatory Count</span>
                  <span className="text-white">{alliance.members} Nations</span>
                </div>
                <div className="flex justify-between text-[9px] text-white/40">
                  <span>Primary Lens</span>
                  <span className="text-white text-right">{alliance.primary_threat}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 border border-[#ff0040]/30 bg-[#ff0040]/5 space-y-4">
          <h3 className="text-sm font-black text-[#ff0040] uppercase tracking-widest leading-none">Bloc Collision Feedback</h3>
          <p className="text-[10px] text-[#ff0040]/70 leading-relaxed italic normal-case">
            Overlapping mandates between BRICS+ economic frameworks and SCO security protocols are creating a secondary "Gray Market" block. Alignment between NATO and AUKUS is increasingly viewed by the Global South as an exclusionary maritime perimeter.
          </p>
          <div className="text-[9px] text-[#ff0040] font-black underline uppercase">Systemic Stability Warning: Fragmenting Consensus</div>
        </div>
      </div>
    </PageWrapper>
  );
}
