'use client';

import React, { useMemo } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface IntelAgency {
  id: string;
  name: string;
  abbreviation: string;
  country: string;
  focus_areas: string[];
  notable_operations: string[];
  personnel: string;
  budget: string;
  headquarters: string;
  founded: number;
}

export default function IntelPage() {
  const { data: agencies, loading, error, apiError, isDemoData } = useApiData<IntelAgency[]>('/api/intel', []);

  const groupedAgencies = useMemo(() => {
    if (!agencies) return [];
    const groups: { [key: string]: IntelAgency[] } = {};
    agencies.forEach(agency => {
      if (!groups[agency.country]) {
        groups[agency.country] = [];
      }
      groups[agency.country].push(agency);
    });
    return Object.entries(groups).map(([country, agencies]) => ({ country, agencies }));
  }, [agencies]);

  return (
    <PageWrapper title="INTELLIGENCE AGENCIES" subtitle="GLOBAL APPARATUS DATABASE // OPERATIONAL HISTORIES" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4 uppercase">DECRYPTING_AGENCY_ORBAT...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4 uppercase">INTEL_LINK_FAILURE: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-12 pb-20">
        <div className="space-y-12">
          {groupedAgencies.map((group) => (
            <div key={group.country}>
              <h2 className="text-2xl font-normal text-ink mb-6 flex items-center gap-3">
                <span className="w-8 h-[2px] bg-hostile"></span>
                {group.country}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {group.agencies.map((agency) => (
                  <div key={agency.id} className="bg-white/5 border border-hairline rounded-sm p-6 hover:border-white/20 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-normal text-ink">{agency.name}</h3>
                        <div className="text-hostile text-sm font-normal mt-1">{agency.abbreviation}</div>
                      </div>
                      <div className="text-right text-[10px] text-body-mid font-mono">
                        <div>BUDGET: {agency.budget}</div>
                        <div>STAFF: {agency.personnel}</div>
                        <div>FOUNDED: {agency.founded}</div>
                      </div>
                    </div>

                    <div className="mb-6">
                      <div className="text-[10px] text-body-mid mb-2 font-normal tracking-caption-mono-sm leading-none uppercase">FOCUS AREAS</div>
                      <div className="flex flex-wrap gap-2">
                        {agency.focus_areas.map(area => (
                          <span key={area} className="px-2 py-1 bg-white/10 text-[10px] rounded text-body border border-hairline">
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] text-body-mid mb-2 font-normal tracking-caption-mono-sm leading-none uppercase">NOTABLE OPERATIONS</div>
                      <ul className="list-disc list-inside text-sm text-body space-y-1 font-mono">
                        {agency.notable_operations.map(op => (
                          <li key={op}>{op}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
