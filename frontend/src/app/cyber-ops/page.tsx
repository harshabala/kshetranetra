'use client';

import React from 'react';
import CyberAttackMap from '@/components/CyberAttackMap';

export default function CyberOpsPage() {
  return (
    <div style={{ background: '#0a0a0a', minHeight: '100vh', padding: '80px 24px 40px', fontFamily: 'monospace', color: '#e0e0e0' }}>
      <h1 style={{ color: '#ff0040', fontSize: 28, fontWeight: 'bold', letterSpacing: 4, textAlign: 'center', marginBottom: 8 }}>
        CYBER OPERATIONS CENTER
      </h1>
      <p style={{ color: '#555', textAlign: 'center', fontSize: 12, marginBottom: 24 }}>
        Real-time cyber threat intelligence and state-sponsored attack tracking
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'ACTIVE THREATS', value: '12', color: '#ff0040' },
          { label: 'CRITICAL SEVERITY', value: '5', color: '#ff8800' },
          { label: 'TOP THREAT ACTOR', value: 'CHN', color: '#ffbf00' },
          { label: 'GLOBAL DEFCON', value: 'ELEVATED', color: '#ff0040' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#110000', border: '1px solid #ff004020', borderRadius: 8, padding: 16, textAlign: 'center' }}>
            <div style={{ color: '#555', fontSize: 9, letterSpacing: 2 }}>{s.label}</div>
            <div style={{ color: s.color, fontSize: 20, fontWeight: 'bold', marginTop: 4 }}>{s.value}</div>
          </div>
        ))}
      </div>
      <CyberAttackMap />
    </div>
  );
}
