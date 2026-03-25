'use client';

import React from 'react';
import MilitaryAcademies from '@/components/MilitaryAcademies';

const academyData = [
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
  },
  {
    "name": "United States Air Force Academy",
    "country": "USA",
    "branch": "Air Force / Space Force",
    "founded_year": 1954,
    "location": "Colorado Springs, CO",
    "annual_intake": 1100,
    "course_duration_years": 4,
    "notable_alumni": ["Sullenberger", "Grissom"],
    "specializations": ["Aeronautical Engineering", "Astronautics", "Cyber"],
    "motto": "Integrity First, Service Before Self, Excellence in All We Do"
  },
  {
    "name": "Royal Military Academy Sandhurst",
    "country": "GBR",
    "branch": "Army",
    "founded_year": 1812,
    "location": "Sandhurst, Berkshire",
    "annual_intake": 800,
    "course_duration_years": 1,
    "notable_alumni": ["Churchill", "Montgomery", "Prince William"],
    "specializations": ["Leadership", "Drill", "Command"],
    "motto": "Serve to Lead"
  },
  {
    "name": "École Spéciale Militaire de Saint-Cyr",
    "country": "FRA",
    "branch": "Army",
    "founded_year": 1802,
    "location": "Coëtquidan, Brittany",
    "annual_intake": 200,
    "course_duration_years": 3,
    "notable_alumni": ["De Gaulle", "Lyautey"],
    "specializations": ["Strategy", "History", "Operational Command"],
    "motto": "Ils s'instruisent pour vaincre"
  },
  {
    "name": "National Defence Academy",
    "country": "IND",
    "branch": "Joint (Army/Navy/Air)",
    "founded_year": 1954,
    "location": "Khadakwasla, Pune",
    "annual_intake": 400,
    "course_duration_years": 3,
    "notable_alumni": ["R.N. Singh", "Karambir Singh"],
    "specializations": ["Joint Operations", "Physical Training", "Science"],
    "motto": "Seva Paramo Dharma"
  },
  {
    "name": "Indian Military Academy",
    "country": "IND",
    "branch": "Army",
    "founded_year": 1932,
    "location": "Dehradun",
    "annual_intake": 450,
    "course_duration_years": 1.5,
    "notable_alumni": ["Sam Manekshaw", "Vikram Batra"],
    "specializations": ["Combat Leadership", "Mountain Warfare"],
    "motto": "Veerata Aur Vivek"
  },
  {
    "name": "Frunze Military Academy",
    "country": "RUS",
    "branch": "Army",
    "founded_year": 1918,
    "location": "Moscow",
    "annual_intake": 300,
    "course_duration_years": 2,
    "notable_alumni": ["Zhukov", "Konev", "Rokossovsky"],
    "specializations": ["Operational Art", "Combined Arms"],
    "motto": "Power in Truth"
  },
  {
    "name": "PLA National Defence University",
    "country": "CHN",
    "branch": "Joint",
    "founded_year": 1985,
    "location": "Beijing",
    "annual_intake": 500,
    "course_duration_years": 2,
    "notable_alumni": ["Xi Jinping (Honorary)", "Zhang Youxia"],
    "specializations": ["Political Work", "Informatized Warfare"],
    "motto": "Truth, Innovation, Rigor"
  },
  {
    "name": "Naval War College",
    "country": "USA",
    "branch": "Navy (Senior Office)",
    "founded_year": 1884,
    "location": "Newport, RI",
    "annual_intake": 600,
    "course_duration_years": 1,
    "notable_alumni": ["Mahan", "Spruance", "Halsey"],
    "specializations": ["Sea Power", "Policy Analysis", "War Gaming"],
    "motto": "Viribus Mari Victoria"
  }
];

export default function MilitaryAcademiesPage() {
  const totalIntake = academyData.reduce((sum, a) => sum + a.annual_intake, 0);

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono">
      <div className="max-w-7xl mx-auto space-y-8 text-[#00ff41]">
        <header className="border-b border-[#00ff41]/30 pb-4 flex justify-between items-end">
          <div>
            <h1 className="text-4xl font-black tracking-tighter uppercase italic">
              Military <span className="text-white">Academies</span>
            </h1>
            <p className="text-[#00ff41]/60 text-sm mt-2">
              ELITE LEADERSHIP INSTITUTIONS // OFFICER CORPS BREEDING GROUNDS
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-white/40 uppercase">Global Annual Intake</div>
            <div className="text-[#00ff41] text-xs font-bold font-mono">{totalIntake.toLocaleString()} OFFICERS / YEAR</div>
          </div>
        </header>

        <div className="p-4 bg-[#111] border border-[#ffbf00]/30 text-[#ffbf00] flex items-center gap-4 text-xs font-bold uppercase transition-all">
          <span className="text-2xl animate-pulse">!</span>
          <span>Admissions Data reflects active 2024-2025 academic cycles. All duration parameters are for commissioning courses only.</span>
        </div>

        <MilitaryAcademies academies={academyData} />

        <div className="pt-8 border-t border-[#00ff41]/20 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="p-4 border border-[#00ff41]/10 bg-[#0a0a0a]">
            <h3 className="text-xs font-bold text-white uppercase mb-3 tracking-widest leading-none">Strategic Importance</h3>
            <p className="text-[10px] text-white/40 leading-relaxed">
              Military academies are the bedrock of a nation's defense capability, shaping the doctrinal thinking and tactical proficiency of its future commanders. The institutions listed above represent the premier tier of global military education, often fostering international cooperation through exchange programs and joint exercises.
            </p>
          </div>
          <div className="p-4 border border-[#00ff41]/10 bg-[#0a0a0a]">
            <h3 className="text-xs font-bold text-white uppercase mb-3 tracking-widest leading-none">System Legend</h3>
            <div className="grid grid-cols-2 gap-2 text-[9px] uppercase">
              <div className="text-[#00e5ff]">Branch: Specific Force Component</div>
              <div className="text-[#00ff41]">Intake: Annual Cadet Admission Cap</div>
              <div className="text-white/50">Motto: Institutional Directive</div>
              <div className="text-[#ffbf00]">Specializations: Core Curricula Focus</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
