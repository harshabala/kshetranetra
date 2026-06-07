'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import ResourceSecurityDashboard from '@/components/ResourceSecurityDashboard';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_RESERVES = [
  {
    "country": "USA",
    "reserves": {
      "strategic_petroleum_reserve": { "value": 350, "unit": "million barrels", "days_coverage": 18 },
      "natural_gas": { "value": 460, "unit": "trillion cubic feet", "rank": 4 },
      "rare_earth_minerals": { "status": "critical_dependency", "primary_source": "CHN" }
    },
    "energy_independence_index": 8.5,
    "vulnerability_score": 4
  },
  {
    "country": "CHN",
    "reserves": {
      "strategic_petroleum_reserve": { "value": 500, "unit": "million barrels", "days_coverage": 40 },
      "coal": { "value": 140, "unit": "billion tons", "rank": 4 },
      "rare_earth_minerals": { "status": "dominant", "global_share": 0.6 }
    },
    "energy_independence_index": 7.0,
    "vulnerability_score": 6
  },
  {
    "country": "RUS",
    "reserves": {
      "crude_oil": { "value": 80, "unit": "billion barrels", "rank": 6 },
      "natural_gas": { "value": 1600, "unit": "trillion cubic feet", "rank": 1 },
      "minerals": ["Platinum", "Palladium", "Gold"]
    },
    "energy_independence_index": 9.5,
    "vulnerability_score": 2
  },
  {
    "country": "SAU",
    "reserves": {
      "crude_oil": { "value": 267, "unit": "billion barrels", "rank": 2 },
      "natural_gas": { "value": 330, "unit": "trillion cubic feet", "rank": 6 }
    },
    "energy_independence_index": 10.0,
    "vulnerability_score": 3
  },
  {
    "country": "IND",
    "reserves": {
      "strategic_petroleum_reserve": { "value": 39, "unit": "million barrels", "days_coverage": 9.5 },
      "coal": { "value": 110, "unit": "billion tons", "rank": 5 },
      "rare_earth_minerals": { "status": "exploration", "recent_discovery": "Lithium/J&K" }
    },
    "energy_independence_index": 4.5,
    "vulnerability_score": 8
  },
  {
    "country": "DEU",
    "reserves": {
      "strategic_petroleum_reserve": { "value": 160, "unit": "million barrels", "days_coverage": 90 },
      "natural_gas_storage": { "value": 0.95, "unit": "capacity_ratio", "status": "full" }
    },
    "energy_independence_index": 3.0,
    "vulnerability_score": 7
  },
  {
    "country": "JPN",
    "reserves": {
      "strategic_petroleum_reserve": { "value": 500, "unit": "million barrels", "days_coverage": 240 },
      "lng_storage": { "value": 20, "unit": "days" }
    },
    "energy_independence_index": 2.0,
    "vulnerability_score": 9
  },
  {
    "country": "AUS",
    "reserves": {
      "iron_ore": { "value": 25, "unit": "billion tons", "rank": 1 },
      "lithium": { "value": 6.2, "unit": "million tons", "rank": 2 },
      "lng": { "value": 100, "unit": "trillion cubic feet", "rank": 13 }
    },
    "energy_independence_index": 9.0,
    "vulnerability_score": 3
  }
];

export default function ResourcesPage() {
  const { data: reservesData, loading, error, apiError, isDemoData } = useApiData('/api/infrastructure', FALLBACK_RESERVES);
  const reserves = reservesData || [];
  const mostVulnerable = reserves.length > 0 ? reserves.reduce((prev, curr) => (prev.vulnerability_score > curr.vulnerability_score) ? prev : curr).country : 'N/A';

  return (
    <PageWrapper title="RESOURCE SECURITY" subtitle="STRATEGIC COMMODITY RESERVES & ENERGY INDEPENDENCE TRACKER" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
      {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
      <div className="max-w-7xl mx-auto space-y-8 pb-20 text-accent-twilight">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 bg-canvas-soft/40 border border-accent-breeze/20 text-[11px] leading-relaxed text-body font-mono">
             <span className="font-normal block mb-2 text-ink">// ANALYTICAL FRAMEWORK</span>
             Reserves are calculated based on active consumption rates under peacetime conditions. In conflict scenarios, "Days Coverage" is expected to decrease significantly.
          </div>
          <div className="p-4 bg-canvas-soft/40 border border-hostile/20 text-[11px] leading-relaxed text-body font-mono">
             <span className="font-normal block mb-2 text-ink">// RARE EARTH WARNING</span>
             Critical reliance on external providers for high-tech manufacturing remains a primary vulnerability for Western and Indo-Pacific blocs.
          </div>
        </div>

        <ResourceSecurityDashboard reserves={reserves} />

        <div className="pt-8 border-t border-hairline space-y-4">
          <div className="text-[10px] text-body-mid uppercase font-normal tracking-caption-mono-sm leading-none text-right">Node Impact: {mostVulnerable}</div>
          <p className="text-[10px] text-ink/20 leading-relaxed italic max-w-3xl">
            Strategic Reserves data is derived from IEA records and national security declarations. Underground mineral wealth estimates are based on proven recoverable reserves as of 2024.
          </p>
        </div>
      </div>
    </PageWrapper>
  );
}
