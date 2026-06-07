'use client';

import React, { useState } from 'react';

interface Academy {
  name: string;
  country: string;
  branch: string;
  founded_year: number;
  location: string;
  annual_intake: number;
  course_duration_years: number;
  notable_alumni: string[];
  specializations: string[];
  motto: string;
}

interface Props {
  academies: Academy[];
}

const MilitaryAcademies: React.FC<Props> = ({ academies }) => {
  const [filter, setFilter] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<string>('All');

  const branches = ['All', ...Array.from(new Set(academies.map(a => a.branch)))];
  
  const filtered = academies.filter(a => {
    const matchesFilter = a.name.toLowerCase().includes(filter.toLowerCase()) || 
                          a.country.toLowerCase().includes(filter.toLowerCase());
    const matchesBranch = selectedBranch === 'All' || a.branch === selectedBranch;
    return matchesFilter && matchesBranch;
  });

  return (
    <div className="space-y-6 font-mono text-sm">
      <div className="flex flex-col md:flex-row gap-4 mb-8">
        <input
          type="text"
          placeholder="SEARCH ACADEMY / COUNTRY..."
          className="flex-grow bg-[#0d0f15] border border-[#00ff41]/30 p-2 text-xs text-[#00ff41] focus:border-[#00ff41] outline-none"
          onChange={(e) => setFilter(e.target.value)}
        />
        <select 
          className="bg-[#0d0f15] border border-[#00ff41]/30 p-2 text-xs text-[#00ff41] outline-none"
          onChange={(e) => setSelectedBranch(e.target.value)}
        >
          {branches.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(academy => (
          <div key={academy.name} className="bg-[#111] border border-white/5 p-5 flex flex-col justify-between group hover:border-[#00ff41]/40 transition-all relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 opacity-5 text-4xl font-bold uppercase pointer-events-none">{academy.country}</div>
            
            <div className="mb-4">
              <div className="flex justify-between items-start mb-1">
                <h3 className="text-white font-bold uppercase leading-tight group-hover:text-[#00ff41] transition-colors">{academy.name}</h3>
              </div>
              <div className="text-[10px] text-[#00e5ff] uppercase font-bold">{academy.branch} // EST. {academy.founded_year}</div>
            </div>

            <div className="space-y-4">
              <div className="p-2 bg-[#0d0f15] border-l-2 border-[#00ff41]/50 text-[10px] text-white/70 italic">
                "{academy.motto}"
              </div>

              <div className="grid grid-cols-2 gap-4 text-[10px]">
                <div>
                  <div className="text-white/40 uppercase">Location</div>
                  <div className="text-white">{academy.location}</div>
                </div>
                <div>
                  <div className="text-white/40 uppercase">Intake (p.a.)</div>
                  <div className="text-white">{academy.annual_intake} CADETS</div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] text-white/40 uppercase">Specializations</div>
                <div className="flex flex-wrap gap-1">
                  {academy.specializations.map(s => (
                    <span key={s} className="px-1.5 py-0.5 bg-[#00ff41]/5 border border-[#00ff41]/10 text-[9px] text-[#00ff41]/80">{s}</span>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] text-white/40 uppercase">Notable Alumni</div>
                <div className="text-[10px] text-white/60">
                  {academy.notable_alumni.join(', ') || 'N/A'}
                </div>
              </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center text-[10px]">
              <span className="text-white/30 uppercase">Duration: {academy.course_duration_years} Years</span>
              <button className="text-[#00ff41] hover:underline uppercase font-bold decoration-dotted underline-offset-4">View Syllabus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MilitaryAcademies;
