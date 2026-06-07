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
    return <div className="text-hostile p-4 text-center">NO DATA AVAILABLE</div>;
  }

  const activeDoctrine = doctrines.find(d => d.country_code === activeTab) || doctrines[0];

  return (
    <div className="bg-canvas text-body font-mono w-full max-w-5xl mx-auto border border-hairline overflow-hidden flex flex-col h-[700px]">
      {/* Header & Tabs */}
      <div className="border-b border-hairline bg-canvas-soft/60 pt-4 px-4 sticky top-0 z-10">
        <h2 className="text-xl font-normal mb-4 text-accent-sunset tracking-caption-mono-sm flex items-center gap-2">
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
              className={`px-6 py-3 font-normal text-sm tracking-caption-mono-sm uppercase transition-colors whitespace-nowrap border-b-2 ${ activeTab === doctrine.country_code ? 'border-hairline text-accent-breeze bg-accent-breeze/5' : 'border-transparent text-body-mid hover:text-body hover:bg-canvas-soft' }`}
            >
              [ {doctrine.country_code} ]
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          <div className="mb-6 flex justify-between items-start border-b border-hairline pb-4">
            <div>
              <h3 className="text-3xl font-normal text-ink mb-2">{activeDoctrine.doctrine_name}</h3>
              <p className="text-sm text-body max-w-3xl leading-relaxed">{activeDoctrine.description}</p>
            </div>
            {activeDoctrine.combat_philosophy && (
               <div className="text-right ml-4 hidden md:block">
                  <span className="text-xs text-hostile block uppercase tracking-caption-mono-sm mb-1">Philosophy</span>
                   <span className="text-sm border border-hairline bg-canvas-soft/40 px-3 py-1 inline-block">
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
                <h4 className="text-accent-breeze font-normal text-sm tracking-caption-mono-sm mb-3 border-l-2 border-hairline pl-2 uppercase">Core Principles</h4>
                <ol className="list-decimal list-outside ml-4 space-y-2 text-sm text-body">
                  {activeDoctrine.key_principles?.map((principle, idx) => (
                    <li key={idx} className="pl-2 leading-relaxed">{principle}</li>
                  ))}
                </ol>
              </div>

              {activeDoctrine.force_structure && (
                <div>
                  <h4 className="text-ink font-normal text-sm tracking-caption-mono-sm mb-2 border-l-2 border-white pl-2 uppercase">Force Structure</h4>
                  <p className="text-sm text-body leading-relaxed bg-canvas-soft/30 p-3 border border-hairline">
                    {activeDoctrine.force_structure}
                  </p>
                </div>
              )}
            </div>

            {/* Right Column (Strengths/Weaknesses) */}
            <div className="space-y-6">
              <div className="bg-accent-breeze/5 border border-hairline/20 p-4">
                <h4 className="text-accent-breeze font-normal text-sm tracking-caption-mono-sm mb-3 flex items-center gap-2">
                  <span className="text-lg">+</span> TACTICAL STRENGTHS
                </h4>
                <ul className="space-y-2 text-sm text-body">
                  {activeDoctrine.strengths?.map((strength, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-accent-breeze font-normal mt-1">::</span> {strength}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-hostile/5 border border-hostile/20 p-4">
                <h4 className="text-hostile font-normal text-sm tracking-caption-mono-sm mb-3 flex items-center gap-2">
                  <span className="text-lg">-</span> VULNERABILITIES
                </h4>
                <ul className="space-y-2 text-sm text-body">
                  {activeDoctrine.weaknesses?.map((weakness, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-hostile font-normal mt-1">::</span> {weakness}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Operations Timeline */}
          {activeDoctrine.notable_operations && activeDoctrine.notable_operations.length > 0 && (
            <div className="mt-8 border-t border-hairline pt-6">
              <h4 className="text-accent-sunset font-normal text-sm tracking-caption-mono-sm mb-6 uppercase flex items-center gap-2">
                <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Execution History
              </h4>
              <div className="relative border-l-2 border-hairline ml-3 space-y-6 pl-6">
                {activeDoctrine.notable_operations.map((op, idx) => (
                  <div key={idx} className="relative">
                    {/* Timeline dot */}
                    <div className="absolute w-3 h-3 bg-accent-sunset -left-[31px] top-1.5" />
                    <div className="bg-canvas-soft/40 border border-hairline p-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-normal text-ink">{op.name}</span>
                        <span className="text-xs bg-canvas-soft text-accent-sunset px-2 py-0.5 border border-hairline/20 font-normal">{op.year}</span>
                      </div>
                      <p className="text-sm text-body mt-2 italic">&quot;{op.outcome}&quot;</p>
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
