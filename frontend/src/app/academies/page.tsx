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
        <div className="flex justify-between items-end border-b border-white/5 pb-6">
          <div className="p-4 bg-[#111] border border-[#ffbf00]/20 text-[#ffbf00] flex items-center gap-4 text-[10px] font-black uppercase transition-all rounded-xl">
            <span className="text-xl animate-pulse">!</span>
            <span>Admissions Data reflects active 2024-2025 academic cycles. All duration parameters are for commissioning courses only.</span>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase font-mono font-black tracking-widest">Global Annual Intake</div>
            <div className="text-[#00ff41] text-xl font-black font-mono tracking-tighter italic">{totalIntake.toLocaleString()} OFFICERS / YEAR</div>
          </div>
        </div>

        {loading && <div className="text-[#00e5ff] animate-pulse font-mono py-2 uppercase text-xs">SYNCHRONIZING_ACADEMY_DATABASE...</div>}
        {error && <div className="text-[#ff0040] font-mono py-2 uppercase text-xs">DATABASE_LINK_FAILURE: {error}</div>}

        <MilitaryAcademies academies={academies || []} />

        <div className="pt-12 border-t border-white/5 grid grid-cols-1 md:grid-cols-2 gap-8 pb-12">
          <div className="p-6 border border-white/5 bg-[#111] rounded-2xl">
            <h3 className="text-[10px] font-black text-white uppercase mb-4 tracking-[0.3em] flex items-center gap-2">
              <span className="w-2 h-2 bg-[#00ff41] rounded-full animate-pulse" />
              Strategic Importance
            </h3>
            <p className="text-[11px] text-gray-500 leading-relaxed font-mono uppercase font-bold">
              Military academies are the bedrock of a nation's defense capability, shaping the doctrinal thinking and tactical proficiency of its future commanders. The institutions listed above represent the premier tier of global military education, often fostering international cooperation through exchange programs and joint exercises.
            </p>
          </div>
          <div className="p-6 border border-white/5 bg-[#111] rounded-2xl">
            <h3 className="text-[10px] font-black text-white uppercase mb-4 tracking-[0.3em] flex items-center gap-2">
              <span className="w-2 h-2 bg-[#ffbf00] rounded-full animate-pulse" />
              System Legend
            </h3>
            <div className="grid grid-cols-2 gap-4 text-[10px] font-mono font-black uppercase tracking-wider">
              <div className="flex flex-col">
                <span className="text-[#00e5ff]">Branch: </span>
                <span className="text-gray-500 text-[8px]">Specific Force Component</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[#00ff41]">Intake: </span>
                <span className="text-gray-500 text-[8px]">Annual Cadet Admission Cap</span>
              </div>
              <div className="flex flex-col">
                <span className="text-white/50">Motto: </span>
                <span className="text-gray-500 text-[8px]">Institutional Directive</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[#ffbf00]">Focus: </span>
                <span className="text-gray-500 text-[8px]">Core Curricula Focus</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
