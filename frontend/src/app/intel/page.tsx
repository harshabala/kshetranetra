'use client';

import React from 'react';

const INTEL_AGENCIES = [
  {
    country: "USA",
    agencies: [
      {
        name: "Central Intelligence Agency",
        abbreviation: "CIA",
        focus_areas: ["HUMINT", "Covert Action", "Global Analysis"],
        notable_operations: ["Operation Neptune Spear", "Operation Cyclone"],
        personnel: "21,500+",
        budget: "$15B+"
      },
      {
        name: "National Security Agency",
        abbreviation: "NSA",
        focus_areas: ["SIGINT", "Cyber Warfare", "Cryptography"],
        notable_operations: ["Stuxnet (alleged)", "PRISM"],
        personnel: "32,000+",
        budget: "$10B+"
      }
    ]
  },
  {
    country: "Russia",
    agencies: [
      {
        name: "Foreign Intelligence Service",
        abbreviation: "SVR",
        focus_areas: ["Foreign Espionage", "Industrial Espionage", "Disinformation"],
        notable_operations: ["SolarWinds Hack", "Operation Ghost Stories"],
        personnel: "13,000+",
        budget: "Classified"
      },
      {
        name: "Main Directorate of the General Staff",
        abbreviation: "GRU",
        focus_areas: ["Military Intelligence", "Assassinations", "Cyber Sabotage"],
        notable_operations: ["2016 Election Interference", "Skripal Poisoning"],
        personnel: "Classified",
        budget: "Classified"
      }
    ]
  },
  {
    country: "China",
    agencies: [
      {
        name: "Ministry of State Security",
        abbreviation: "MSS",
        focus_areas: ["Counterintelligence", "Tech Theft", "Diaspora Monitoring"],
        notable_operations: ["Operation Fox Hunt", "OPM Data Breach"],
        personnel: "100,000+",
        budget: "Classified"
      }
    ]
  },
  {
    country: "Israel",
    agencies: [
      {
        name: "Institute for Intelligence and Special Operations",
        abbreviation: "Mossad",
        focus_areas: ["Counter-Terrorism", "Covert Ops", "Targeted Killings"],
        notable_operations: ["Operation Wrath of God", "Iran Nuclear Archive Theft"],
        personnel: "7,000+",
        budget: "$2.7B"
      }
    ]
  }
];

export default function IntelPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-12">
        <header className="border-b border-white/10 pb-6">
          <h1 className="text-3xl font-bold text-white mb-2 tracking-wider">INTELLIGENCE AGENCIES</h1>
          <p className="text-gray-400">Global intelligence apparatus database and operational histories.</p>
        </header>

        <div className="space-y-12">
          {INTEL_AGENCIES.map((group) => (
            <div key={group.country}>
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <span className="w-8 h-[2px] bg-red-500"></span>
                {group.country}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {group.agencies.map((agency) => (
                  <div key={agency.abbreviation} className="bg-white/5 border border-white/10 rounded-lg p-6 hover:border-white/20 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-white">{agency.name}</h3>
                        <div className="text-red-400 text-sm font-bold mt-1">{agency.abbreviation}</div>
                      </div>
                      <div className="text-right text-xs text-gray-500">
                        <div>BUDGET: {agency.budget}</div>
                        <div>STAFF: {agency.personnel}</div>
                      </div>
                    </div>

                    <div className="mb-6">
                      <div className="text-xs text-gray-500 mb-2 font-bold tracking-widest leading-none">FOCUS AREAS</div>
                      <div className="flex flex-wrap gap-2">
                        {agency.focus_areas.map(area => (
                          <span key={area} className="px-2 py-1 bg-white/10 text-xs rounded text-gray-300">
                            {area}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-gray-500 mb-2 font-bold tracking-widest leading-none">NOTABLE OPERATIONS</div>
                      <ul className="list-disc list-inside text-sm text-gray-400 space-y-1">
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
    </div>
  );
}
