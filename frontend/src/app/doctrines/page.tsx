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
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase">DECRYPTION_ERROR: {error}</div>}
      
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex gap-4 mb-8">
          {(['land', 'naval', 'air'] as const).map(d => (
            <button
              key={d}
              onClick={() => setDomain(d)}
              className={`px-6 py-2 border rounded uppercase tracking-caption-mono-sm font-normal transition-all duration-300 ${ domain === d ? 'bg-accent-sunset/20 border-accent-sunset text-accent-sunset' : 'bg-transparent border-hairline text-body-mid hover:border-white/30 hover:text-ink/60' }`}
            >
              {d} DOMAIN
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-accent-sunset animate-pulse font-mono tracking-caption-mono-sm uppercase py-10 text-center border border-hairline bg-white/5">
            [ACCESSING_SECURE_ARCHIVE_NODE] :: DOWNLOADING {domain.toUpperCase()} DOCTRINAL MANUALS...
          </div>
        ) : (
          <DoctrineViewer doctrines={doctrines || FALLBACK_DATA} />
        )}
      </div>
    </PageWrapper>
  );
}
