'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import Link from 'next/link';
import { CountryFlag } from '@/components/CountryFlag';
import { useApiData } from '@/hooks/useApiData';

interface CountrySummary {
  code: string;
  name: string;
  region?: string;
  /** Formatted defense budget; null when the seed has no figure. */
  budget?: string | null;
  /** Capability tier; only demo data carries one. */
  tier?: number;
}

const FALLBACK_COUNTRIES: CountrySummary[] = [
  { code: 'USA', name: 'United States', budget: '$886.0B', tier: 1 },
  { code: 'CHN', name: 'China', budget: '$296.0B', tier: 1 },
  { code: 'RUS', name: 'Russian Federation', budget: '$109.0B', tier: 1 },
  { code: 'IND', name: 'India', budget: '$75.0B', tier: 2 },
  { code: 'GBR', name: 'United Kingdom', budget: '$68.5B', tier: 1 },
  { code: 'FRA', name: 'France', budget: '$47.0B', tier: 1 },
  { code: 'ISR', name: 'Israel', budget: '$24.0B', tier: 1 },
  { code: 'PAK', name: 'Pakistan', budget: '$8.5B', tier: 3 },
  { code: 'IRN', name: 'Iran', budget: '$10.0B', tier: 2 },
  { code: 'PRK', name: 'North Korea', budget: '$4.0B', tier: 3 },
];

export default function CountryIndexPage() {
  const { data: countries, loading, error, apiError, isDemoData } = useApiData<CountrySummary[]>('/api/countries', FALLBACK_COUNTRIES);

  return (
    <div className="min-h-screen bg-canvas text-cyan-50 p-6 md:p-12 font-sans selection:bg-canvas-soft selection:text-cyan-50">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header section */}
        <header className="border-b border-cyan-900/50 pb-6 mb-8">
          <h1 className="text-4xl md:text-5xl font-normal tracking-tighter text-accent-breeze">
            COUNTRY PROFILES
          </h1>
          <p className="mt-4 text-cyan-600/80 text-lg uppercase tracking-caption-mono-sm">
            Strategic, Military, and Geopolitical Intelligence
          </p>
        </header>

        {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}

        {/* Grid section */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {(countries || []).map((country) => (
            <Link 
              key={country.code} 
              href={`/country/${country.code}`}
              className="group relative flex flex-col p-6 rounded-sm border border-cyan-900/30 bg-canvas-card/40 backdrop-blur-sm transition-all duration-300 hover:bg-zinc-800/60 hover:border-accent-breeze/50 overflow-hidden"
            >
              {/* Corner accents */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-hairline/0 transition-all duration-300 group-hover:border-accent-breeze/80 rounded-tl-xl" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-hairline/0 transition-all duration-300 group-hover:border-accent-breeze/80 rounded-br-xl" />

              <div className="flex items-center justify-between mb-4">
                <CountryFlag code={country.code} size="lg" />
                <span className="text-xs font-mono font-normal text-body-mid bg-canvas/80 px-2 py-1 rounded border border-hairline">
                  {country.code}
                </span>
              </div>
              
              <h2 className="text-2xl font-normal mb-2 text-zinc-100 group-hover:text-accent-breeze transition-colors">
                {country.name}
              </h2>
              
              <div className="mt-auto pt-4 space-y-3 border-t border-hairline/50">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-body-mid uppercase tracking-wider text-xs font-normal">Defense Budget</span>
                  <span className="font-mono text-accent-breeze">{country.budget ?? '—'}</span>
                </div>
                
                {typeof country.tier === 'number' && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-body-mid uppercase tracking-wider text-xs font-normal">Capability Tier</span>
                    <div className="flex gap-1">
                      {[1, 2, 3].map((t) => (
                        <div
                          key={t}
                          className={`w-3 h-3 rounded-sm ${ t >= country.tier! ? (country.tier === 1 ? 'bg-accent-breeze' : country.tier === 2 ? 'bg-amber-500' : 'bg-rose-500') : 'bg-zinc-800' }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>

      </div>
    </div>
  );
}
