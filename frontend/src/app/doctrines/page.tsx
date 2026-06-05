'use client';

import React, { useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import DoctrineViewer, { Doctrine } from '@/components/DoctrineViewer';
import { useApiData } from '@/hooks/useApiData';

export default function DoctrinesPage() {
  const [domain, setDomain] = useState<'land' | 'naval' | 'air'>('land');
  
  const FALLBACK_DATA: Doctrine[] = [
    {
      country_code: 'MOCK',
      doctrine_name: `MOCK ${domain.toUpperCase()} DOCTRINE`,
      description: 'API not available or domain data missing. Using placeholder data.',
      key_principles: ['Strategic Mobility', 'Combined Arms Integration'],
      strengths: ['High Adaptability'],
      weaknesses: ['Logistical Intensity'],
      notable_operations: []
    }
  ];

  const { data: doctrines, loading, error, apiError, isDemoData } = useApiData<Doctrine[]>(`/api/doctrines/${domain}`, FALLBACK_DATA);

  return (
    <PageWrapper title="MILITARY DOCTRINES" subtitle="DOWNLOADING DOCTRINAL MANUALS // STRATEGIC FRAMEWORKS" isDemoData={isDemoData} error={apiError}>
      {error && <div className="text-[#ff0040] font-mono py-4 px-4 uppercase">DECRYPTION_ERROR: {error}</div>}
      
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex gap-4 mb-8">
          {(['land', 'naval', 'air'] as const).map(d => (
            <button
              key={d}
              onClick={() => setDomain(d)}
              className={`px-6 py-2 border rounded uppercase tracking-widest font-bold transition-all duration-300 ${
                domain === d 
                  ? 'bg-[#ffbf00]/20 border-[#ffbf00] text-[#ffbf00] shadow-[0_0_15px_rgba(255,191,0,0.2)]' 
                  : 'bg-transparent border-white/10 text-white/30 hover:border-white/30 hover:text-white/60'
              }`}
            >
              {d} DOMAIN
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-[#ffbf00] animate-pulse font-mono tracking-widest uppercase py-10 text-center border border-white/5 bg-white/5">
            [ACCESSING_SECURE_ARCHIVE_NODE] :: DOWNLOADING {domain.toUpperCase()} DOCTRINAL MANUALS...
          </div>
        ) : (
          <DoctrineViewer doctrines={doctrines || FALLBACK_DATA} />
        )}
      </div>
    </PageWrapper>
  );
}
