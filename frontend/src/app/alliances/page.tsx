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
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4">LADING_BLOC_INTEL...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

      <div className="max-w-7xl mx-auto space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(alliancesData || []).map((alliance) => (
            <div key={alliance.id} className="p-5 border border-hairline bg-canvas-card space-y-4 hover:border-hairline transition-all">
              <div className="flex justify-between items-start">
                <span className="text-[11px] text-body-mid font-normal tracking-caption-mono-sm">{alliance.id.toUpperCase()}</span>
                <div className={`h-1.5 w-1.5 rounded-full ${alliance.status.includes('Enhanced') ? 'bg-hostile animate-pulse' : 'bg-accent-breeze'}`} />
              </div>
              <div className="space-y-1">
                <div className="text-xl font-normal text-ink italic tracking-tighter leading-tight">{alliance.name}</div>
                <div className="text-[11px] text-ink font-normal">{alliance.status}</div>
              </div>
              <div className="pt-4 border-t border-hairline space-y-2">
                <div className="flex justify-between text-[11px] text-body-mid">
                  <span>Signatory Count</span>
                  <span className="text-ink">{alliance.members} Nations</span>
                </div>
                <div className="flex justify-between text-[11px] text-body-mid">
                  <span>Primary Lens</span>
                  <span className="text-ink text-right">{alliance.primary_threat}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-6 border border-hostile/30 bg-hostile/5 space-y-4">
          <h3 className="text-sm font-normal text-hostile uppercase tracking-caption-mono-sm leading-none">Bloc Collision Feedback</h3>
          <p className="text-[11px] text-hostile/70 leading-relaxed italic normal-case">
            Overlapping mandates between BRICS+ economic frameworks and SCO security protocols are creating a secondary "Gray Market" block. Alignment between NATO and AUKUS is increasingly viewed by the Global South as an exclusionary maritime perimeter.
          </p>
          <div className="text-[11px] text-hostile font-normal underline uppercase">Systemic Stability Warning: Fragmenting Consensus</div>
        </div>
      </div>
    </PageWrapper>
  );
}
