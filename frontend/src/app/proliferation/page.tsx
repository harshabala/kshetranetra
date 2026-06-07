'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';
import ProliferationMap from '@/components/ProliferationMap';
import { useApiData } from '@/hooks/useApiData';

interface Proliferator {
  id: string;
  entity: string;
  origin: string;
  primary_market: string;
  status: string;
  suspected_routes: string[];
  alert_level: 'Critical' | 'High' | 'Medium' | 'Low';
}

export default function ProliferationPage() {
  const { data: proliferators, loading, error, apiError, isDemoData } = useApiData<Proliferator[]>('/api/proliferation', []);

  const criticalCount = proliferators?.filter(p => p.alert_level === 'Critical').length || 0;

  return (
    <PageWrapper title="ARMS PROLIFERATION" subtitle="ILLICIT TRADE MONITORING // END-USER CERTIFICATE (EUC) VALIDATION" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-hostile animate-pulse font-mono py-4 px-4 uppercase text-xs">SCANNING_ILLICIT_NETWORKS...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase text-xs">INTELLIGENCE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex justify-between items-end border-b border-hostile/30 pb-4">
          <div className="text-right ml-auto">
            <div className="text-[10px] text-body-mid uppercase font-mono">Global Alert Level</div>
            <div className="text-hostile text-xl font-normal font-mono uppercase tracking-tighter italic">
              {criticalCount > 0 ? 'CRITICAL_THREAT_DETECTED' : 'ELEVATED MONITORING'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-hairline text-[10px] uppercase text-ink/60 leading-relaxed italic font-mono">
            <span className="text-hostile font-normal block mb-1">Enforcement Advisory</span>
            Current monitoring indicates a 14% increase in "dark-fleeting" activity within the Indian Ocean theater. Automated AIS tracking is being countered by sophisticated spoofing arrays.
          </div>
          <div className="p-4 bg-canvas-soft border border-accent-sunset/20 text-[10px] uppercase text-accent-sunset leading-relaxed italic font-mono">
            <span className="font-normal block mb-1">Dual-Use Alert</span>
            High-precision CNC machines and carbon fiber precursors are being routed through shell corporations in neutral jurisdictions. Destination remains unconfirmed.
          </div>
        </div>

        <div className="bg-canvas border border-hostile/20 rounded-sm overflow-hidden">
          <div className="bg-hostile/5 border-b border-hostile/10 px-6 py-3 flex justify-between items-center">
            <span className="text-[10px] text-hostile font-normal tracking-caption-mono-sm uppercase font-mono">Proliferation Vector Map</span>
            <span className="text-[9px] text-hostile/60 font-mono italic">SIGINT_OVERLAY: ACTIVE</span>
          </div>
          <div className="p-6">
            <ProliferationMap proliferators={(proliferators || []) as any} />
          </div>
        </div>

        <div className="pt-8 border-t border-hairline grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <h4 className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm leading-none font-mono">Detection Methodology</h4>
            <p className="text-[10px] text-body-mid leading-relaxed italic normal-case font-mono">
              Data is aggregated from UN Security Council Panel of Experts reports, commercial satellite imagery, and maritime insurance claim discrepancies.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
