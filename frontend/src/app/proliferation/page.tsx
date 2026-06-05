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
      {loading && <div className="text-[#ff0040] animate-pulse font-mono py-4 px-4 uppercase text-xs">SCANNING_ILLICIT_NETWORKS...</div>}
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase text-xs">INTELLIGENCE_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="flex justify-between items-end border-b border-[#ff0040]/30 pb-4">
          <div className="text-right ml-auto">
            <div className="text-[10px] text-white/40 uppercase font-mono">Global Alert Level</div>
            <div className="text-[#ff0040] text-xl font-bold font-mono uppercase tracking-tighter italic">
              {criticalCount > 0 ? 'CRITICAL_THREAT_DETECTED' : 'ELEVATED MONITORING'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 border border-white/10 text-[10px] uppercase text-white/60 leading-relaxed italic font-mono">
            <span className="text-[#ff0040] font-bold block mb-1">Enforcement Advisory</span>
            Current monitoring indicates a 14% increase in "dark-fleeting" activity within the Indian Ocean theater. Automated AIS tracking is being countered by sophisticated spoofing arrays.
          </div>
          <div className="p-4 bg-[#ffbf00]/5 border border-[#ffbf00]/20 text-[10px] uppercase text-[#ffbf00] leading-relaxed italic font-mono">
            <span className="font-bold block mb-1">Dual-Use Alert</span>
            High-precision CNC machines and carbon fiber precursors are being routed through shell corporations in neutral jurisdictions. Destination remains unconfirmed.
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-[#ff0040]/20 rounded-xl overflow-hidden shadow-2xl">
          <div className="bg-[#ff0040]/5 border-b border-[#ff0040]/10 px-6 py-3 flex justify-between items-center">
            <span className="text-[10px] text-[#ff0040] font-bold tracking-widest uppercase font-mono">Proliferation Vector Map</span>
            <span className="text-[9px] text-[#ff0040]/60 font-mono italic">SIGINT_OVERLAY: ACTIVE</span>
          </div>
          <div className="p-6">
            <ProliferationMap proliferators={(proliferators || []) as any} />
          </div>
        </div>

        <div className="pt-8 border-t border-white/5 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-widest leading-none font-mono">Detection Methodology</h4>
            <p className="text-[10px] text-white/30 leading-relaxed italic normal-case font-mono">
              Data is aggregated from UN Security Council Panel of Experts reports, commercial satellite imagery, and maritime insurance claim discrepancies.
            </p>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
