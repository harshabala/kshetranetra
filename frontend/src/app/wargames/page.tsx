'use client';

import React, { useState } from 'react';

const WARGAME_SCENARIOS = [
  {
    id: "south-china-sea-blockade",
    title: "South China Sea Blockade",
    description: "A naval blockade scenario in the South China Sea involving multiple regional powers and global superpower intervention.",
    difficulty: "Hard",
    involved_parties: ["CHN", "USA", "TWN", "JPN"],
    terrain_type: "Naval/Archipelago",
    estimated_duration: "14-21 days",
    details: "This scenario explores a sudden escalation where a naval blockade completely cuts off shipping lanes. Players must navigate diplomatic backchannels while managing fleet deployments and avoiding direct conflict that could lead to full-scale war."
  },
  {
    id: "baltic-incursion",
    title: "Baltic Incursion",
    description: "A rapid land and cyber offensive aimed at destabilizing the Baltic states.",
    difficulty: "Medium",
    involved_parties: ["RUS", "NATO", "EST", "LVA", "LTU"],
    terrain_type: "Land/Cyber",
    estimated_duration: "7-10 days",
    details: "Centered around hybrid warfare, this scenario requires integrating kinetic defense with robust cybersecurity measures. The opening phase focuses entirely on info-ops and infrastructure disruption prior to border skirmishes."
  },
  {
    id: "himalayan-standoff",
    title: "Himalayan Standoff",
    description: "High-altitude border dispute escalating into localized conventional conflict.",
    difficulty: "Extreme",
    involved_parties: ["IND", "CHN"],
    terrain_type: "Mountainous",
    estimated_duration: "30-45 days",
    details: "Logistics and extreme weather limit heavy armor deployment. Focus is on light infantry, long-range artillery, drone surveillance, and securing strategic vantage points under brutal environmental conditions."
  },
  {
    id: "hormuz-closure",
    title: "Strait of Hormuz Closure",
    description: "Total shutdown of the critical oil chokepoint through mine-laying and asymmetric naval swarm tactics.",
    difficulty: "Hard",
    involved_parties: ["IRN", "USA", "SAU", "GBR"],
    terrain_type: "Strait/Coastal",
    estimated_duration: "10-15 days",
    details: "Evaluating the economic fallout and rapid military response required to clear mines and secure safe passage for commercial shipping while engaging fast attack craft and coastal missile batteries."
  }
];

export default function WargamesPage() {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="border-b border-white/10 pb-6">
          <h1 className="text-3xl font-bold text-white mb-2 tracking-wider">WARGAME SCENARIOS</h1>
          <p className="text-gray-400">Select a scenario to view detailed parameters and load operational data.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {WARGAME_SCENARIOS.map((scenario) => (
            <div 
              key={scenario.id}
              className={`bg-white/5 border border-white/10 rounded-lg p-6 hover:border-white/20 transition-all cursor-pointer ${expandedId === scenario.id ? 'ring-1 ring-white/30' : ''}`}
              onClick={() => setExpandedId(expandedId === scenario.id ? null : scenario.id)}
            >
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-white">{scenario.title}</h2>
                <span className={`px-2 py-1 text-xs font-bold rounded ${
                  scenario.difficulty === 'Extreme' ? 'bg-red-900/50 text-red-400' :
                  scenario.difficulty === 'Hard' ? 'bg-orange-900/50 text-orange-400' :
                  'bg-yellow-900/50 text-yellow-400'
                }`}>
                  {scenario.difficulty}
                </span>
              </div>
              
              <p className="text-gray-400 text-sm mb-6 line-clamp-2">
                {scenario.description}
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
                {scenario.involved_parties.map(party => (
                  <span key={party} className="px-2 py-1 bg-white/10 text-xs rounded text-gray-300">
                    {party}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-4 text-xs text-gray-500 mt-auto">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  {scenario.terrain_type}
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  {scenario.estimated_duration}
                </span>
              </div>

              {expandedId === scenario.id && (
                <div className="mt-6 pt-6 border-t border-white/10 animate-fade-in">
                  <h3 className="text-sm font-bold text-white mb-2">OPERATIONAL DETAILS</h3>
                  <p className="text-sm text-gray-400 leading-relaxed">
                    {scenario.details}
                  </p>
                  <button className="mt-4 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm rounded transition-colors w-full border border-white/10 font-bold">
                    LOAD SCENARIO
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
