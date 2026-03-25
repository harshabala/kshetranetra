'use client';

import React from 'react';
import AirOperationsBoard from '@/components/AirOperationsBoard';

export default function AirOpsPage() {
  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#00ff41', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        AIR TASKING ORDER — 24HR OPERATIONS
      </h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>
        Combined Force Air Component Commander (CFACC) — Joint Operations ATO
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
        <div style={{ background: '#111', border: '1px solid #ffbf0022', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>IN PROGRESS</div>
          <div style={{ color: '#ffbf00', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>4</div>
        </div>
        <div style={{ background: '#111', border: '1px solid #00ff4122', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>COMPLETED</div>
          <div style={{ color: '#00ff41', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>4</div>
        </div>
        <div style={{ background: '#111', border: '1px solid #88888822', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>UPCOMING</div>
          <div style={{ color: '#888', fontSize: 24, fontWeight: 'bold', marginTop: 4 }}>4</div>
        </div>
        <div style={{ background: '#111', border: '1px solid #00e5ff22', borderRadius: 8, padding: 16, textAlign: 'center' }}>
          <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>WEATHER</div>
          <div style={{ color: '#00e5ff', fontSize: 12, fontWeight: 'bold', marginTop: 4 }}>CLR / WIND 10KTS / VIS UNLIM</div>
        </div>
      </div>

      <AirOperationsBoard />
    </div>
  );
}
