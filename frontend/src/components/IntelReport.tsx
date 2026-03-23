'use client';

import React from 'react';

type Classification = 'UNCLASSIFIED' | 'CONFIDENTIAL' | 'SECRET' | 'TOP_SECRET';
type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

interface ReportSection {
  heading: string;
  content: string;
  confidence: Confidence;
}

interface IntelReportProps {
  report: {
    title: string;
    classification: Classification;
    date: string;
    analyst: string;
    subject_country: string;
    sections: ReportSection[];
    key_judgments: string[];
    sources: string[];
  };
}

const CLASS_CONFIG: Record<Classification, { color: string; bg: string; text: string; header: string }> = {
  UNCLASSIFIED: { color: 'text-green-700', bg: 'bg-green-600', text: 'text-white', header: 'bg-green-100' },
  CONFIDENTIAL: { color: 'text-blue-700', bg: 'bg-blue-600', text: 'text-white', header: 'bg-blue-100' },
  SECRET: { color: 'text-red-700', bg: 'bg-red-600', text: 'text-white', header: 'bg-red-100' },
  TOP_SECRET: { color: 'text-yellow-500', bg: 'bg-black', text: 'text-yellow-500', header: 'bg-yellow-100' },
};

export default function IntelReport({ report }: IntelReportProps) {
  const cfg = CLASS_CONFIG[report.classification];
  const formattedClass = report.classification.replace('_', ' ');

  return (
    <div className="bg-white text-slate-900 font-serif max-w-4xl mx-auto shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden print:shadow-none print:w-full">
      {/* Action Buttons */}
      <div className="absolute top-4 right-4 flex gap-2 print:hidden z-10">
        <button className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-xs font-sans font-bold tracking-widest rounded shadow-sm transition-colors uppercase">Copy</button>
        <button className="px-3 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-sans font-bold tracking-widest rounded shadow-sm transition-colors uppercase">Export PDF</button>
      </div>

      {/* Top Banner */}
      <div className={`w-full py-2.5 text-center font-bold tracking-[0.4em] font-sans text-sm ${cfg.bg} ${cfg.text}`}>
        {formattedClass} // {formattedClass} // {formattedClass}
      </div>

      <div className="p-12 md:p-16">
        {/* Header Block */}
        <div className="flex flex-col items-center mb-12 border-b-4 border-slate-900 pb-10">
          {/* Mock Department Seal */}
          <svg className="w-24 h-24 mb-6" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="none" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx="50" cy="50" r="41" fill="none" stroke="#0f172a" strokeWidth="1" />
            <polygon points="50,15 61,38 85,41 68,58 72,82 50,70 28,82 32,58 15,41 39,38" fill="#0f172a" stroke="#0f172a" strokeWidth="1"/>
            <path d="M50 15 L50 70 M15 41 L85 41 M28 82 L72 82" stroke="white" strokeWidth="1.5" opacity="0.3"/>
            <circle cx="50" cy="50" r="30" fill="none" stroke="#0f172a" strokeWidth="0.5" strokeDasharray="3 3"/>
          </svg>
          
          <div className="text-2xl font-bold tracking-widest mb-1 font-sans uppercase text-slate-900">Department of Strategic Assessment</div>
          <div className="text-sm font-sans tracking-[0.2em] text-slate-500 mb-10 uppercase">Classified Intelligence Report</div>
          
          <h1 className="text-3xl md:text-4xl font-bold text-center leading-tight mb-8 max-w-2xl text-slate-900">{report.title}</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-3 text-sm w-full max-w-2xl font-sans mt-4 bg-slate-50 p-5 border border-slate-300">
            <div className="flex justify-between border-b border-slate-300 pb-1.5">
              <span className="font-bold text-slate-500 uppercase">Date of Assessment:</span>
              <span className="font-bold text-slate-900">{report.date}</span>
            </div>
            <div className="flex justify-between border-b border-slate-300 pb-1.5">
              <span className="font-bold text-slate-500 uppercase">Subject Nation:</span>
              <span className="font-bold text-slate-900">{report.subject_country}</span>
            </div>
            <div className="flex justify-between border-b border-slate-300 pb-1.5 md:border-b-0 pt-1.5 md:pt-0">
              <span className="font-bold text-slate-500 uppercase">Primary Analyst:</span>
              <span className="text-slate-900">{report.analyst}</span>
            </div>
            <div className="flex justify-between pt-1.5 md:pt-0">
              <span className="font-bold text-slate-500 uppercase">Handling Rules:</span>
              <span className="font-bold text-red-700 tracking-wider">NOFORN / ORCON</span>
            </div>
          </div>
        </div>

        {/* Key Judgments */}
        <div className={`mb-14 border-l-4 border-slate-900 bg-slate-100/50 p-6 md:p-8 shadow-sm`}>
          <h2 className="text-lg font-bold uppercase tracking-widest mb-5 font-sans justify-start flex items-center gap-3 text-slate-900 border-b-2 border-slate-200 pb-2">
            <svg className="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Key Judgments
          </h2>
          <ul className="list-disc pl-5 space-y-4">
            {report.key_judgments.map((kj, i) => (
              <li key={i} className="leading-relaxed text-slate-800 text-lg font-medium">{kj}</li>
            ))}
          </ul>
        </div>

        {/* Sections */}
        <div className="space-y-12">
          {report.sections.map((sec, i) => (
            <div key={i} className="text-slate-800 break-inside-avoid">
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl font-bold font-sans text-slate-300">{i + 1}.0</span>
                  <h3 className="text-xl font-bold uppercase tracking-wide text-slate-900">{sec.heading}</h3>
                </div>
                <div className="md:ml-auto">
                  <span className={`text-[10px] font-sans font-bold px-2.5 py-1 border rounded shrink-0 uppercase tracking-widest ${
                    sec.confidence === 'HIGH' ? 'bg-green-50 text-green-700 border-green-300' :
                    sec.confidence === 'MEDIUM' ? 'bg-yellow-50 text-yellow-700 border-yellow-300' :
                    'bg-red-50 text-red-700 border-red-300'
                  }`}>
                    {sec.confidence} CONFIDENCE
                  </span>
                </div>
              </div>
              <div className="leading-relaxed whitespace-pre-wrap md:pl-12 text-[15px] text-justify">
                {sec.content}
              </div>
            </div>
          ))}
        </div>

        {/* Sources Footer */}
        <div className="mt-20 pt-8 border-t-2 border-slate-200 font-sans text-sm pb-8">
          <h3 className="font-bold uppercase tracking-widest mb-4 text-slate-500 text-xs">Sourced Intelligence Streams</h3>
          <ul className="space-y-2 text-xs text-slate-600 font-mono">
            {report.sources.map((s, i) => (
              <li key={i} className="flex gap-2 items-start">
                <span className="text-slate-400">[{`${String(i + 1).padStart(2, '0')}`}]</span>
                <span className="uppercase">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Bottom Banner */}
      <div className={`w-full py-2.5 text-center font-bold tracking-[0.4em] font-sans text-sm ${cfg.bg} ${cfg.text}`}>
        {formattedClass} // {formattedClass} // {formattedClass}
      </div>
    </div>
  );
}
