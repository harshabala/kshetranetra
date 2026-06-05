'use client';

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
        
        {loading && <div style={{ color: '#00e5ff', fontFamily: 'monospace', fontSize: 10, marginBottom: 8 }} className="animate-pulse font-mono uppercase text-center">SYNCHRONIZING_ATO_SCHEDULE...</div>}
        {error && <div style={{ color: '#ff0040', fontFamily: 'monospace', fontSize: 10, marginBottom: 8 }} className="font-mono uppercase text-center">DATABASE_LINK_FAILURE: {error}</div>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
          <div style={{ background: '#111', border: '1px solid #ffbf0022', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>IN PROGRESS</div>
            <div style={{ color: '#ffbf00', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{inProgress}</div>
          </div>
          <div style={{ background: '#111', border: '1px solid #00ff4122', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>COMPLETED</div>
            <div style={{ color: '#00ff41', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{completed}</div>
          </div>
          <div style={{ background: '#111', border: '1px solid #88888822', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>UPCOMING</div>
            <div style={{ color: '#888', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>{upcoming}</div>
          </div>
          <div style={{ background: '#111', border: '1px solid #00e5ff22', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>WEATHER</div>
            <div style={{ color: '#00e5ff', fontSize: 12, fontWeight: 'bold', marginTop: 4 }}>CLR / WIND 10KTS / VIS UNLIM</div>
          </div>
        </div>

        <AirOperationsBoard missions={missions || []} />
      </div>
    </PageWrapper>
  );
}
