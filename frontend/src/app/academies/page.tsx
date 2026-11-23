'use client';

import React from 'react';
import MilitaryAcademies from '@/components/MilitaryAcademies';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_ACADEMIES = [
  {
    "name": "United States Military Academy",
    "country": "USA",
    "branch": "Army",
    "founded_year": 1802,
    "location": "West Point, NY",
    "annual_intake": 1200,
    "course_duration_years": 4,
    "notable_alumni": ["Eisenhower", "MacArthur", "Grant"],
    "specializations": ["Leadership", "Civil Engineering", "Tactics"],
    "motto": "Duty, Honor, Country"
  },
  {
    "name": "United States Naval Academy",
    "country": "USA",
    "branch": "Navy/Marines",
    "founded_year": 1845,
    "location": "Annapolis, MD",
    "annual_intake": 1200,
    "course_duration_years": 4,
    "notable_alumni": ["McCain", "Carter", "Nimitz"],
    "specializations": ["Naval Science", "Oceanography", "Aviation"],
    "motto": "Ex Scientia Tridens"
  }
];

export default function MilitaryAcademiesPage() {
  const { data: academies, loading, error, apiError, isDemoData } = useApiData<any[]>('/api/academies', FALLBACK_ACADEMIES);
  const totalIntake = (academies || []).reduce((sum, a) => sum + (a.annual_intake || 0), 0);

  return (
    <PageWrapper 
      title="MILITARY ACADEMIES" 
      subtitle="ELITE LEADERSHIP INSTITUTIONS // OFFICER CORPS BREEDING GROUNDS"
     isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex justify-between items-end border-b border-hairline pb-6">
          <div className="p-4 bg-canvas-card border border-accent-sunset/20 text-accent-sunset flex items-center gap-4 text-[11px] font-normal uppercase transition-all rounded-sm">
            <span className="text-xl animate-pulse">!</span>
            <span>Admissions Data reflects active 2024-2025 academic cycles. All duration parameters are for commissioning courses only.</span>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-body-mid uppercase font-mono font-normal tracking-caption-mono-sm">Global Annual Intake</div>
            <div className="text-ink text-xl font-normal font-mono tracking-tighter italic">{totalIntake.toLocaleString()} OFFICERS / YEAR</div>
          </div>
        </div>

        {loading && <div className="text-accent-twilight animate-pulse font-mono py-2 uppercase text-xs">SYNCHRONIZING_ACADEMY_DATABASE...</div>}
        {error && <div className="text-hostile font-mono py-2 uppercase text-xs">DATABASE_LINK_FAILURE: {error}</div>}

        <MilitaryAcademies academies={academies || []} />

        <div className="pt-12 border-t border-hairline grid grid-cols-1 md:grid-cols-2 gap-8 pb-12">
          <div className="p-6 border border-hairline bg-canvas-card rounded-sm">
            <h3 className="text-[11px] font-normal text-ink uppercase mb-4 tracking-caption-mono-sm flex items-center gap-2">
              <span className="w-2 h-2 bg-accent-breeze rounded-full animate-pulse" />
              Strategic Importance
            </h3>
            <p className="text-[11px] text-body-mid leading-relaxed font-mono uppercase font-normal">
              Military academies are the bedrock of a nation's defense capability, shaping the doctrinal thinking and tactical proficiency of its future commanders. The institutions listed above represent the premier tier of global military education, often fostering international cooperation through exchange programs and joint exercises.
            </p>
          </div>
          <div className="p-6 border border-hairline bg-canvas-card rounded-sm">
            <h3 className="text-[11px] font-normal text-ink uppercase mb-4 tracking-caption-mono-sm flex items-center gap-2">
              <span className="w-2 h-2 bg-accent-sunset rounded-full animate-pulse" />
              System Legend
            </h3>
            <div className="grid grid-cols-2 gap-4 text-[11px] font-mono font-normal uppercase tracking-wider">
              <div className="flex flex-col">
                <span className="text-accent-twilight">Branch: </span>
                <span className="text-body-mid text-[11px]">Specific Force Component</span>
              </div>
              <div className="flex flex-col">
                <span className="text-ink">Intake: </span>
                <span className="text-body-mid text-[11px]">Annual Cadet Admission Cap</span>
              </div>
              <div className="flex flex-col">
                <span className="text-body-mid">Motto: </span>
                <span className="text-body-mid text-[11px]">Institutional Directive</span>
              </div>
              <div className="flex flex-col">
                <span className="text-accent-sunset">Focus: </span>
                <span className="text-body-mid text-[11px]">Core Curricula Focus</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
