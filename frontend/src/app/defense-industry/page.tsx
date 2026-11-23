'use client';

import React, { useMemo } from 'react';
import DefenseIndustryPanel from '@/components/DefenseIndustryPanel';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_DATA = [
  {
    "name": "Lockheed Martin",
    "country": "USA",
    "revenue_usd_billions": 67.6,
    "employees": 122000,
    "key_products": ["F-35 Lightning II", "HIMARS", "Aegis"],
    "major_contracts": [
      {"client": "USA", "product": "F-35 Block 4", "value_b": 30.0, "year": 2023},
      {"client": "Poland", "product": "HIMARS", "value_b": 10.0, "year": 2023}
    ],
    "specializations": ["Aerospace", "Missile Defense", "Space"]
  },
  {
    "name": "RTX (Raytheon)",
    "country": "USA",
    "revenue_usd_billions": 67.1,
    "employees": 185000,
    "key_products": ["Patriot", "Tomahawk", "Standard Missile"],
    "major_contracts": [
      {"client": "Germany", "product": "Patriot PAC-3", "value_b": 1.2, "year": 2024}
    ],
    "specializations": ["Missiles", "Sensors", "EW"]
  },
  {
    "name": "Northrop Grumman",
    "country": "USA",
    "revenue_usd_billions": 39.3,
    "employees": 95000,
    "key_products": ["B-21 Raider", "Global Hawk", "Sentinel ICBM"],
    "major_contracts": [
      {"client": "USA", "product": "B-21 Production", "value_b": 5.0, "year": 2024}
    ],
    "specializations": ["Stealth", "Nuclear Triad", "Autonomous"]
  },
  {
    "name": "Boeing Defense",
    "country": "USA",
    "revenue_usd_billions": 24.9,
    "employees": 140000,
    "key_products": ["F-15EX", "AH-64 Apache", "P-8 Poseidon"],
    "major_contracts": [
      {"client": "Israel", "product": "F-15IA", "value_b": 18.0, "year": 2024}
    ],
    "specializations": ["Combat Aircraft", "Rotorcraft"]
  },
  {
    "name": "General Dynamics",
    "country": "USA",
    "revenue_usd_billions": 42.3,
    "employees": 105000,
    "key_products": ["M1 Abrams", "Virginia-class Sub", "Stryker"],
    "major_contracts": [
      {"client": "USA", "product": "Columbia-class Sub", "value_b": 15.0, "year": 2021}
    ],
    "specializations": ["Nuclear Submarines", "Armor"]
  },
  {
    "name": "BAE Systems",
    "country": "GBR",
    "revenue_usd_billions": 29.5,
    "employees": 93000,
    "key_products": ["Type 26 Frigate", "Eurofighter", "M777"],
    "major_contracts": [
      {"client": "Australia", "product": "Hunter-class Frigate", "value_b": 35.0, "year": 2018}
    ],
    "specializations": ["Naval", "Combat Air", "Land"]
  },
  {
    "name": "Leonardo",
    "country": "ITA",
    "revenue_usd_billions": 16.2,
    "employees": 51000,
    "key_products": ["AW101", "M-346", "KRONOS Radar"],
    "major_contracts": [
      {"client": "UK", "product": "GCAP", "value_b": 2.5, "year": 2023}
    ],
    "specializations": ["Helicopters", "Aeronautics"]
  },
  {
    "name": "Thales",
    "country": "FRA",
    "revenue_usd_billions": 18.5,
    "employees": 77000,
    "key_products": ["Sea Fire Radar", "Sonars", "Squid EW"],
    "major_contracts": [
      {"client": "Greece", "product": "FDI Systems", "value_b": 1.2, "year": 2022}
    ],
    "specializations": ["Sensors", "EW"]
  },
  {
    "name": "AVIC",
    "country": "CHN",
    "revenue_usd_billions": 79.5,
    "employees": 400000,
    "key_products": ["J-20", "Y-20", "Wing Loong"],
    "major_contracts": [
      {"client": "China", "product": "J-20 Batch", "value_b": 10.0, "year": 2024}
    ],
    "specializations": ["Military Aviation", "UAVs"]
  },
  {
    "name": "Rostec",
    "country": "RUS",
    "revenue_usd_billions": 30.0,
    "employees": 500000,
    "key_products": ["Su-35", "S-400", "Kinzhal"],
    "major_contracts": [
      {"client": "India", "product": "S-400", "value_b": 5.4, "year": 2018}
    ],
    "specializations": ["Aviation", "Air Defense"]
  },
  {
    "name": "Hanwha Aerospace",
    "country": "KOR",
    "revenue_usd_billions": 6.5,
    "employees": 10000,
    "key_products": ["K9 Thunder", "Redback IFV", "Chunmoo"],
    "major_contracts": [
      {"client": "Poland", "product": "K9/Chunmoo", "value_b": 12.0, "year": 2022}
    ],
    "specializations": ["Artillery", "Land Platforms"]
  },
  {
    "name": "Rafael",
    "country": "ISR",
    "revenue_usd_billions": 3.4,
    "employees": 8000,
    "key_products": ["Iron Dome", "Spike ATGM", "Trophy APS"],
    "major_contracts": [
      {"client": "USA", "product": "Iron Dome", "value_b": 0.4, "year": 2019}
    ],
    "specializations": ["Missile Defense", "Active Protection"]
  },
  {
    "name": "DRDO",
    "country": "IND",
    "revenue_usd_billions": 2.8,
    "employees": 30000,
    "key_products": ["Agni V", "BrahMos", "Arjun Tank"],
    "major_contracts": [
      {"client": "Philippines", "product": "BrahMos", "value_b": 0.37, "year": 2022}
    ],
    "specializations": ["Strategic Weapons", "R&D"]
  }
];

export default function DefenseIndustryPage() {
  const { data: companies, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/defense-companies', FALLBACK_DATA);

  const totalRevenue = useMemo(() => (companies || []).reduce((sum, c) => sum + (c.revenue_usd_billions || 0), 0), [companies]);
  const largestCompany = useMemo(() => {
    if (!companies || companies.length === 0) return "-";
    return (companies || []).reduce((prev, curr) => ((prev.revenue_usd_billions || 0) > (curr.revenue_usd_billions || 0)) ? prev : curr).name;
  }, [companies]);
  const usCompanyCount = useMemo(() => (companies || []).filter(c => c.country === 'USA').length, [companies]);

  return (
    <PageWrapper title="GLOBAL DEFENSE INDUSTRY" subtitle="INDUSTRIAL BASE ANALYTICS // TOP CONTRACTOR PERFORMANCE" isDemoData={isDemoData} error={apiError}>
      {loading && <div className="text-ink animate-pulse font-mono py-4 px-4">AUDITING_INDUSTRIAL_BASE...</div>}
      {error && <div className="text-hostile font-mono py-4 px-4">DATA_ACCESS_ERROR: {error}</div>}

      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-canvas-card border border-accent-breeze/10 p-5 rounded-sm">
            <div className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">Largest Entity</div>
            <div className="text-xl font-normal text-ink uppercase mt-1">{largestCompany}</div>
          </div>
          <div className="bg-canvas-card border border-accent-breeze/10 p-5 rounded-sm">
            <div className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">US Representation</div>
            <div className="text-xl font-normal text-accent-twilight uppercase mt-1">{usCompanyCount} Contractors</div>
          </div>
          <div className="bg-canvas-card border border-accent-breeze/10 p-5 rounded-sm">
            <div className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">Industry Health</div>
            <div className="text-xl font-normal text-accent-sunset uppercase mt-1">Expanding</div>
          </div>
        </div>

        {companies && <DefenseIndustryPanel companies={companies} />}

        <div className="p-5 border border-accent-breeze/20 bg-canvas-card/50 text-[11px] text-body-mid leading-relaxed max-w-2xl font-mono uppercase">
          <h4 className="text-ink font-normal mb-2 tracking-caption-mono-sm">Market Volatility Warning</h4>
          <p>
            Defense revenues are subject to multi-year procurement cycles and geopolitical shifts. Figures shown are consolidated from latest financial reports and declared contract awards.
          </p>
          <div className="mt-4 flex items-center justify-between text-[11px] text-ink/20">
             <span>TOTAL_VALUATION_AUDIT: ${totalRevenue.toFixed(1)}B USD</span>
             <span>SOURCE: SIPRI/IISS AGGREGATE</span>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
