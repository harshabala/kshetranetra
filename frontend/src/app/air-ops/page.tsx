'use client';

import { HUD } from '@/lib/design-tokens';

import React from 'react';
import AirOperationsBoard, { MissionBlock } from '@/components/AirOperationsBoard';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

export default function AirOpsPage() {
  const { data: missions, loading, error, apiError, isDemoData } = useApiData<MissionBlock[]>('/api/air-ops', []);

  const inProgress = (missions || []).filter(m => m.status === 'in_progress').length;
  const completed = (missions || []).filter(m => m.status === 'completed').length;
  const upcoming = (missions || []).filter(m => m.status === 'planned').length;

  return (
    <PageWrapper title="AIR TASKING ORDER" subtitle="COMBINED FORCE AIR COMPONENT COMMANDER (CFACC) — JOINT OPERATIONS ATO" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">
        
        {loading && <div style={{ color: HUD.cyan, fontFamily: 'monospace', fontSize: 11, marginBottom: 8 }} className="animate-pulse font-mono uppercase text-center">SYNCHRONIZING_ATO_SCHEDULE...</div>}
        {error && <div style={{ color: HUD.red, fontFamily: 'monospace', fontSize: 11, marginBottom: 8 }} className="font-mono uppercase text-center">DATABASE_LINK_FAILURE: {error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
          <div style={{ background: '#191919', border: `1px solid ${HUD.amber}22`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>IN PROGRESS</div>
            <div style={{ color: HUD.amber, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{inProgress}</div>
          </div>
          <div style={{ background: '#191919', border: `1px solid ${HUD.green}22`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>COMPLETED</div>
            <div style={{ color: HUD.green, fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{completed}</div>
          </div>
          <div style={{ background: '#191919', border: '1px solid #88888822', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>UPCOMING</div>
            <div style={{ color: '#7d8187', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{upcoming}</div>
          </div>
          <div style={{ background: '#191919', border: `1px solid ${HUD.cyan}22`, borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#7d8187', fontSize: 11, letterSpacing: 2 }}>WEATHER</div>
            <div style={{ color: HUD.cyan, fontSize: 12, fontWeight: 'bold', marginTop: 4 }}>CLR / WIND 10KTS / VIS UNLIM</div>
          </div>
        </div>

        <AirOperationsBoard missions={missions || []} />
      </div>
    </PageWrapper>
  );
}
