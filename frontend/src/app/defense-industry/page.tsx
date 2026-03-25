'use client';

import React from 'react';
import DefenseIndustryPanel from '@/components/DefenseIndustryPanel';

const companyData = [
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
  const totalRevenue = companyData.reduce((sum, c) => sum + c.revenue_usd_billions, 0);
  const largestCompany = companyData.reduce((prev, curr) => (prev.revenue_usd_billions > curr.revenue_usd_billions) ? prev : curr).name;
  const usCompanyCount = companyData.filter(c => c.country === 'USA').length;

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="border-b border-[#00ff41]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black text-[#00ff41] tracking-tighter uppercase">
              Global Defense Industry
            </h1>
            <p className="text-[#00ff41]/60 text-sm mt-2">
              INDUSTRIAL BASE ANALYTICS // TOP CONTRACTOR PERFORMANCE
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Global Industry Cap</div>
            <div className="text-[#00ff41] text-xs font-bold font-mono">${totalRevenue.toFixed(1)}B USD</div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#111] border border-[#00ff41]/10 p-4">
            <div className="text-[10px] text-white/40 uppercase">Largest Entity</div>
            <div className="text-xl font-bold text-[#00ff41] uppercase">{largestCompany}</div>
          </div>
          <div className="bg-[#111] border border-[#00ff41]/10 p-4">
            <div className="text-[10px] text-white/40 uppercase">US Representation</div>
            <div className="text-xl font-bold text-[#00e5ff] uppercase">{usCompanyCount} Contractors</div>
          </div>
          <div className="bg-[#111] border border-[#00ff41]/10 p-4">
            <div className="text-[10px] text-white/40 uppercase">Industry Health</div>
            <div className="text-xl font-bold text-[#00ff41] uppercase">Expanding</div>
          </div>
        </div>

        <DefenseIndustryPanel companies={companyData} />

        <div className="p-4 border border-[#00ff41]/20 bg-[#111] text-xs text-white/50 leading-relaxed max-w-2xl">
          <h4 className="text-white font-bold uppercase mb-2">Market Volatility Warning</h4>
          <p>
            Defense revenues are subject to multi-year procurement cycles and geopolitical shifts. Figures shown are consolidated from 2023 financial reports and declared 2024 contract awards.
          </p>
        </div>
      </div>
    </div>
  );
}
