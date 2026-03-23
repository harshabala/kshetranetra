'use client';

import React, { useState } from 'react';

export interface Operation {
  name: string;
  year: number | string;
  outcome: string;
}

export interface Doctrine {
  country_code: string;
  doctrine_name: string;
  description: string;
  key_principles: string[];
  force_structure?: string;
  combat_philosophy?: string;
  notable_operations: Operation[];
  strengths: string[];
  weaknesses: string[];
}

export interface DoctrineViewerProps {
  doctrines: Doctrine[];
}

export default function DoctrineViewer({ doctrines }: DoctrineViewerProps) {
  const [activeTab, setActiveTab] = useState<string>(doctrines[0]?.country_code || '');

  if (!doctrines || doctrines.length === 0) {
    return <div className="text-[#ff0040] p-4 text-center">NO DATA AVAILABLE</div>;
  }

  const activeDoctrine = doctrines.find(d => d.country_code === activeTab) || doctrines[0];

  return (
    <div className="bg-[#0a0a0a] text-gray-300 font-mono w-full max-w-5xl mx-auto border border-white/10 rounded-md overflow-hidden flex flex-col h-[700px]">
      {/* Header & Tabs */}
      <div className="border-b border-white/10 bg-black/60 pt-4 px-4 sticky top-0 z-10">
        <h2 className="text-xl font-bold mb-4 text-[#ffbf00] tracking-widest flex items-center gap-2">
          <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          DOCTRINAL ANALYSIS
        </h2>
        <div className="flex overflow-x-auto custom-scrollbar no-scrollbar">
          {doctrines.map((doctrine) => (
            <button
              key={doctrine.country_code}
              onClick={() => setActiveTab(doctrine.country_code)}
              className={`px-6 py-3 font-bold text-sm tracking-widest uppercase transition-colors whitespace-nowrap border-b-2 ${
                activeTab === doctrine.country_code
                  ? 'border-[#00e5ff] text-[#00e5ff] bg-[#00e5ff]/5'
                  : 'border-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5'
              }`}
            >
              [ {doctrine.country_code} ]
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          <div className="mb-6 flex justify-between items-start border-b border-white/10 pb-4">
            <div>
              <h3 className="text-3xl font-bold text-white mb-2">{activeDoctrine.doctrine_name}</h3>
              <p className="text-sm text-gray-400 max-w-3xl leading-relaxed">{activeDoctrine.description}</p>
            </div>
            {activeDoctrine.combat_philosophy && (
               <div className="text-right ml-4 hidden md:block">
                  <span className="text-xs text-[#ff0040] block uppercase tracking-widest mb-1">Philosophy</span>
                  <span className="text-sm border border-white/10 bg-black/40 px-3 py-1 rounded inline-block">
                    {activeDoctrine.combat_philosophy}
                  </span>
               </div>
            )}
          </div>

          {/* Two-column layout for main contents */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {/* Left Column */}
            <div className="space-y-6">
              <div>
                <h4 className="text-[#00e5ff] font-bold text-sm tracking-widest mb-3 border-l-2 border-[#00e5ff] pl-2 uppercase">Core Principles</h4>
                <ol className="list-decimal list-outside ml-4 space-y-2 text-sm text-gray-300">
                  {activeDoctrine.key_principles?.map((principle, idx) => (
                    <li key={idx} className="pl-2 leading-relaxed">{principle}</li>
                  ))}
                </ol>
              </div>

              {activeDoctrine.force_structure && (
                <div>
                  <h4 className="text-white font-bold text-sm tracking-widest mb-2 border-l-2 border-white pl-2 uppercase">Force Structure</h4>
                  <p className="text-sm text-gray-400 leading-relaxed bg-black/30 p-3 rounded border border-white/5">
                    {activeDoctrine.force_structure}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column (Strengths/Weaknesses) */}
            <div className="space-y-6">
              <div className="bg-[#00ff41]/5 border border-[#00ff41]/20 p-4 rounded">
                <h4 className="text-[#00ff41] font-bold text-sm tracking-widest mb-3 flex items-center gap-2">
                  <span className="text-lg">+</span> TACTICAL STRENGTHS
                </h4>
                <ul className="space-y-2 text-sm text-gray-300">
                  {activeDoctrine.strengths?.map((strength, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#00ff41] font-bold mt-1">::</span> {strength}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-[#ff0040]/5 border border-[#ff0040]/20 p-4 rounded">
                <h4 className="text-[#ff0040] font-bold text-sm tracking-widest mb-3 flex items-center gap-2">
                  <span className="text-lg">-</span> VULNERABILITIES
                </h4>
                <ul className="space-y-2 text-sm text-gray-300">
                  {activeDoctrine.weaknesses?.map((weakness, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#ff0040] font-bold mt-1">::</span> {weakness}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Operations Timeline */}
          {activeDoctrine.notable_operations && activeDoctrine.notable_operations.length > 0 && (
            <div className="mt-8 border-t border-white/10 pt-6">
              <h4 className="text-[#ffbf00] font-bold text-sm tracking-widest mb-6 uppercase flex items-center gap-2">
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Execution History
              </h4>
              <div className="relative border-l-2 border-gray-800 ml-3 space-y-6 pl-6">
                {activeDoctrine.notable_operations.map((op, idx) => (
                  <div key={idx} className="relative">
                    {/* Timeline dot */}
                    <div className="absolute w-3 h-3 bg-[#ffbf00] rounded-full -left-[31px] top-1.5 shadow-[0_0_10px_#ffbf00]" />
                    <div className="bg-black/40 border border-white/5 p-3 rounded">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-white">{op.name}</span>
                        <span className="text-xs bg-[#ffbf00]/10 text-[#ffbf00] px-2 py-0.5 rounded border border-[#ffbf00]/20 font-bold">{op.year}</span>
                      </div>
                      <p className="text-sm text-gray-400 mt-2 italic">&quot;{op.outcome}&quot;</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
