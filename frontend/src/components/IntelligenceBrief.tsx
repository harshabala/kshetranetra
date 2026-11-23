'use client'

import React from 'react';

interface CollectionSource {
  type: 'HUMINT' | 'SIGINT' | 'IMINT' | 'OSINT' | 'MASINT';
  reliability: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  summary: string;
}

interface IntelBrief {
  classification: string;
  date: string;
  theater: string;
  situation: { friendly_forces: string; enemy_forces: string; terrain_weather: string };
  assessment: {
    enemy_intent: string;
    enemy_capability: string;
    most_likely_course_of_action: string;
    most_dangerous_course_of_action: string;
    confidence: 'low' | 'moderate' | 'high';
  };
  collection_sources: CollectionSource[];
  recommendations: string[];
}

interface Props {
  brief: IntelBrief;
}

const CLASS_COLORS: Record<string, string> = {
  UNCLASSIFIED: 'bg-green-700 text-ink',
  CONFIDENTIAL: 'bg-blue-700 text-ink',
  SECRET: 'bg-red-700 text-ink',
  'TOP SECRET': 'bg-amber-600 text-black',
  'TOP SECRET//SCI': 'bg-amber-500 text-black'
};

const RELIABILITY: Record<string, string> = {
  A: 'Completely Reliable',
  B: 'Usually Reliable',
  C: 'Fairly Reliable',
  D: 'Not Usually Reliable',
  E: 'Unreliable',
  F: 'Cannot Be Judged'
};

const CONFIDENCE_COLORS: Record<string, string> = {
  low: 'text-hostile',
  moderate: 'text-accent-sunset-soft',
  high: 'text-accent-breeze'
};

const SOURCE_ICONS: Record<string, string> = {
  HUMINT: '👤',
  SIGINT: '📡',
  IMINT: '🛰️',
  OSINT: '🌐',
  MASINT: '📊'
};

export const IntelligenceBrief: React.FC<Props> = ({ brief }) => {
  const classColor = CLASS_COLORS[brief.classification] || 'bg-red-700 text-ink';
  const confPct = brief.assessment.confidence === 'high' ? 85 : brief.assessment.confidence === 'moderate' ? 55 : 25;

  return (
    <div className="w-full bg-canvas text-body font-mono border border-hairline overflow-hidden">
      {/* Top Classification Banner */}
      <div className={`py-1.5 text-center text-[11px] font-normal uppercase tracking-caption-mono-sm ${classColor}`}>
        {brief.classification}
      </div>

      {/* Document Header */}
      <div className="p-6 border-b border-hairline">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm">Intelligence Summary</span>
            <h2 className="text-2xl font-normal text-ink uppercase tracking-tight mt-1">Theater: {brief.theater}</h2>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-body-mid uppercase font-normal block">DTG</span>
            <span className="text-sm font-normal text-body">{brief.date}</span>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-8">
        {/* 1. SITUATION */}
        <section>
          <SectionHeader number="1" title="SITUATION" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
            <SitCard label="Friendly Forces" text={brief.situation.friendly_forces} color="blue" />
            <SitCard label="Enemy Forces" text={brief.situation.enemy_forces} color="red" />
            <SitCard label="Terrain & Weather" text={brief.situation.terrain_weather} color="slate" />
          </div>
        </section>

        {/* 2. ASSESSMENT */}
        <section>
          <SectionHeader number="2" title="ASSESSMENT" />
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <AssessmentItem label="Enemy Intent" text={brief.assessment.enemy_intent} />
              <AssessmentItem label="Enemy Capability" text={brief.assessment.enemy_capability} />
            </div>

            {/* MLCOA / MDCOA Callout Boxes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-amber-950/15 border-2 border-amber-700">
                <span className="text-[11px] font-normal text-accent-sunset uppercase tracking-caption-mono-sm block mb-2">MLCOA — Most Likely Course of Action</span>
                <p className="text-[11px] text-amber-200 leading-relaxed">{brief.assessment.most_likely_course_of_action}</p>
              </div>
              <div className="p-4 bg-red-950/15 border-2 border-red-700">
                <span className="text-[11px] font-normal text-hostile uppercase tracking-caption-mono-sm block mb-2">MDCOA — Most Dangerous Course of Action</span>
                <p className="text-[11px] text-red-200 leading-relaxed">{brief.assessment.most_dangerous_course_of_action}</p>
              </div>
            </div>

            {/* Confidence Gauge */}
            <div className="flex items-center gap-4 p-3 bg-canvas-soft border border-hairline">
              <span className="text-[11px] font-normal text-body-mid uppercase">Assessment Confidence</span>
              <div className="flex-1 h-2 bg-canvas-card rounded-full overflow-hidden">
                <div className={`h-full transition-all duration-1000 ${brief.assessment.confidence === 'high' ? 'bg-accent-breeze' : brief.assessment.confidence === 'moderate' ? 'bg-amber-500' : 'bg-hostile'}`}
                  style={{ width: `${confPct}%` }} />
              </div>
              <span className={`text-sm font-normal uppercase ${CONFIDENCE_COLORS[brief.assessment.confidence]}`}>{brief.assessment.confidence}</span>
            </div>
          </div>
        </section>

        {/* 3. COLLECTION SOURCES */}
        <section>
          <SectionHeader number="3" title="COLLECTION SOURCES" />
          <div className="mt-4 space-y-2">
            {brief.collection_sources.map((src, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-canvas-card/20 border border-hairline hud-panel">
                <span className="text-lg shrink-0">{SOURCE_ICONS[src.type]}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-normal text-ink uppercase">{src.type}</span>
                    <span className="text-[11px] text-body-mid italic">Reliability: {src.reliability} — {RELIABILITY[src.reliability]}</span>
                  </div>
                  <p className="text-[11px] text-body leading-relaxed">{src.summary}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. RECOMMENDATIONS */}
        <section>
          <SectionHeader number="4" title="RECOMMENDATIONS" />
          <ol className="mt-4 space-y-2 list-decimal list-inside">
            {brief.recommendations.map((rec, i) => (
              <li key={i} className="text-[11px] text-body leading-relaxed pl-2">{rec}</li>
            ))}
          </ol>
        </section>
      </div>

      {/* Bottom Classification Banner */}
      <div className={`py-1.5 text-center text-[11px] font-normal uppercase tracking-caption-mono-sm ${classColor}`}>
        {brief.classification}
      </div>
    </div>
  );
};

const SectionHeader: React.FC<{ number: string; title: string }> = ({ number, title }) => (
  <div className="flex items-center gap-3">
    <span className="text-xs font-normal text-accent-breeze">{number}.</span>
    <h3 className="text-sm font-normal text-ink uppercase tracking-caption-mono-sm">{title}</h3>
    <div className="flex-1 h-[1px] bg-slate-800" />
  </div>
);

const SitCard: React.FC<{ label: string; text: string; color: string }> = ({ label, text, color }) => {
  const borderColor = color === 'blue' ? 'border-blue-800' : color === 'red' ? 'border-hairline' : 'border-hairline';
  return (
    <div className={`p-3 border ${borderColor} hud-panel bg-canvas-card/20`}>
      <span className="text-[11px] font-normal text-body-mid uppercase block mb-2">{label}</span>
      <p className="text-[11px] text-body leading-relaxed">{text}</p>
    </div>
  );
};

const AssessmentItem: React.FC<{ label: string; text: string }> = ({ label, text }) => (
  <div className="p-3 bg-canvas-card/20 border border-hairline hud-panel">
    <span className="text-[11px] font-normal text-body-mid uppercase block mb-1">{label}</span>
    <p className="text-[11px] text-body leading-relaxed">{text}</p>
  </div>
);
