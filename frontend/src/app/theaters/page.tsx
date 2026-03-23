'use client';

import React from 'react';

const THEATERS_DATA = [
  {
    id: "indopacom",
    name: "Indo-Pacific Theater",
    region: "Asia-Pacific",
    strategic_importance: 10,
    key_features: ["South China Sea", "Taiwan Strait", "First Island Chain", "Malacca Strait"],
    installations: ["Guam (Anderson AFB)", "Okinawa (Kadena AB)", "Diego Garcia", "Yokosuka Naval Base"],
    conflicts: ["Taiwan Cross-Strait Tensions", "South China Sea Territorial Disputes"]
  },
  {
    id: "eucom",
    name: "European Theater",
    region: "Europe & Eurasia",
    strategic_importance: 9,
    key_features: ["Suwałki Gap", "Baltic Sea", "Black Sea", "GIUK Gap"],
    installations: ["Ramstein AB", "RAF Lakenheath", "Naval Station Rota", "Aviano AB"],
    conflicts: ["Russo-Ukrainian War", "Baltic NATO Deterrence"]
  },
  {
    id: "centcom",
    name: "Central Command",
    region: "Middle East & Central Asia",
    strategic_importance: 8,
    key_features: ["Strait of Hormuz", "Bab-el-Mandeb", "Suez Canal", "Persian Gulf"],
    installations: ["Al Udeid AB", "Camp Arifjan", "Naval Support Activity Bahrain", "Incirlik AB"],
    conflicts: ["Yemeni Civil War", "Syrian Civil War", "Israel-Iran Proxy Conflict"]
  },
  {
    id: "nordic",
    name: "High North / Arctic",
    region: "Arctic Circle",
    strategic_importance: 7,
    key_features: ["Northern Sea Route", "Barents Sea", "Greenland Ice Sheet"],
    installations: ["Thule AB", "Kola Peninsula Submarine Bases", "Bodø Main Air Station"],
    conflicts: ["Arctic Resource Claims", "Icebreaker Dominance Race"]
  }
];

export default function TheatersPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-300 p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="border-b border-white/10 pb-6">
          <h1 className="text-3xl font-bold text-white mb-2 tracking-wider">THEATERS OF OPERATIONS</h1>
          <p className="text-gray-400">Strategic zones, key geographic features, and critical installations.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {THEATERS_DATA.map((theater) => (
            <div key={theater.id} className="bg-white/5 border border-white/10 rounded-lg p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-white">{theater.name}</h2>
                  <div className="text-sm text-gray-400 mt-1">{theater.region}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-500 mb-1">STRATEGIC RATING</div>
                  <div className="flex gap-1">
                    {[...Array(10)].map((_, i) => (
                      <div 
                        key={i} 
                        className={`w-2 h-4 rounded-sm ${i < theater.strategic_importance ? 'bg-red-500' : 'bg-white/10'}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
                <div>
                  <h3 className="text-xs text-gray-500 font-bold mb-2 tracking-widest">KEY TERRAIN FEATURES</h3>
                  <ul className="list-square list-inside text-sm text-gray-300 space-y-1">
                    {theater.key_features.map((feature, i) => (
                      <li key={i}>{feature}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs text-gray-500 font-bold mb-2 tracking-widest">MAJOR INSTALLATIONS</h3>
                  <ul className="list-square list-inside text-sm text-gray-300 space-y-1">
                    {theater.installations.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-white/10">
                <h3 className="text-xs text-gray-500 font-bold mb-2 tracking-widest">ACTIVE CONFLICTS</h3>
                <div className="flex flex-wrap gap-2">
                  {theater.conflicts.map((conflict, i) => (
                    <span key={i} className="px-2 py-1 bg-red-900/40 border border-red-500/30 text-red-300 text-xs rounded">
                      {conflict}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
