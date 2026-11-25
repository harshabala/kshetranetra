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
          aria-label="Search military academy or country"
          placeholder="SEARCH ACADEMY / COUNTRY..."
          className="flex-grow bg-canvas border border-hairline/30 p-2 text-xs text-accent-breeze focus:border-hairline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
          onChange={(e) => setFilter(e.target.value)}
        />
        <select 
          aria-label="Filter by military branch"
          className="bg-canvas border border-hairline/30 p-2 text-xs text-accent-breeze focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
          onChange={(e) => setSelectedBranch(e.target.value)}
        >
          {branches.map(b => <option key={b} value={b}>{b.toUpperCase()}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(academy => (
          <div key={academy.name} className="bg-canvas-card border border-hairline p-5 flex flex-col justify-between group hover:border-hairline/40 transition-all relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 opacity-5 text-4xl font-normal uppercase pointer-events-none">{academy.country}</div>
            
            <div className="mb-4">
              <div className="flex justify-between items-start mb-1">
                <h3 className="text-ink font-normal uppercase leading-tight group-hover:text-accent-breeze transition-colors">{academy.name}</h3>
              </div>
              <div className="text-[11px] text-accent-breeze uppercase font-normal">{academy.branch} // EST. {academy.founded_year}</div>
            </div>

            <div className="space-y-4">
              <div className="p-2 bg-canvas border-l-2 border-hairline/50 text-[11px] text-ink/70 italic">
                "{academy.motto}"
              </div>

              <div className="grid grid-cols-2 gap-4 text-[11px]">
                <div>
                  <div className="text-body-mid uppercase">Location</div>
                  <div className="text-ink">{academy.location}</div>
                </div>
                <div>
                  <div className="text-body-mid uppercase">Intake (p.a.)</div>
                  <div className="text-ink">{academy.annual_intake} CADETS</div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] text-body-mid uppercase">Specializations</div>
                <div className="flex flex-wrap gap-1">
                  {academy.specializations.map(s => (
                    <span key={s} className="px-1.5 py-0.5 bg-accent-breeze/5 border border-hairline/10 text-[11px] text-accent-breeze/80">{s}</span>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] text-body-mid uppercase">Notable Alumni</div>
                <div className="text-[11px] text-ink/60">
                  {academy.notable_alumni.join(', ') || 'N/A'}
                </div>
              </div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-hairline flex justify-between items-center text-[11px]">
              <span className="text-body-mid uppercase">Duration: {academy.course_duration_years} Years</span>
              <button className="text-accent-breeze hover:underline uppercase font-normal decoration-dotted underline-offset-4">View Syllabus</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MilitaryAcademies;
