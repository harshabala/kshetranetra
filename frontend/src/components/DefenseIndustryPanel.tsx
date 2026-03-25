'use client';

import React, { useState } from 'react';

interface Contract {
  client: string;
  product: string;
  value_b: number;
  year: number;
}

interface Company {
  name: string;
  country: string;
  revenue_usd_billions: number;
  employees: number;
  key_products: string[];
  major_contracts: Contract[];
  specializations: string[];
}

interface Props {
  companies: Company[];
}

const DefenseIndustryPanel: React.FC<Props> = ({ companies }) => {
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [filter, setFilter] = useState('');

  const sortedCompanies = [...companies].sort((a, b) => b.revenue_usd_billions - a.revenue_usd_billions);
  const filteredCompanies = sortedCompanies.filter(c => 
    c.name.toLowerCase().includes(filter.toLowerCase()) || 
    c.country.toLowerCase().includes(filter.toLowerCase()) ||
    c.specializations.some(s => s.toLowerCase().includes(filter.toLowerCase()))
  );

  const maxRevenue = Math.max(...companies.map(c => c.revenue_usd_billions));
  const totalRevenue = companies.reduce((sum, c) => sum + c.revenue_usd_billions, 0);

  return (
    <div className="space-y-8 font-mono text-sm text-[#00ff41]">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Left: Ranked List */}
        <div className="w-full md:w-1/2 space-y-4">
          <div className="flex justify-between items-center bg-[#0a0a0a] p-3 border border-[#00ff41]/20">
            <span className="text-xs uppercase text-[#00e5ff]">Industry Revenue</span>
            <span className="text-xl font-bold">${totalRevenue.toFixed(1)}B</span>
          </div>

          <input
            type="text"
            placeholder="FILTER BY NAME / COUNTRY / SPEC..."
            className="w-full bg-[#0a0a0a] border border-[#00ff41]/30 p-2 text-xs focus:outline-none focus:border-[#00ff41] text-[#00ff41]"
            onChange={(e) => setFilter(e.target.value)}
          />

          <div className="space-y-2 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
            {filteredCompanies.map((company, idx) => (
              <div 
                key={company.name}
                onClick={() => setSelectedCompany(company)}
                className={`p-3 border transition-all cursor-pointer flex justify-between items-center group ${
                  selectedCompany?.name === company.name ? 'border-[#00ff41] bg-[#00ff41]/10' : 'border-[#00ff41]/20 bg-[#0a0a0a]/50 hover:bg-[#00ff41]/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[10px] text-white/30">{idx + 1}</span>
                  <div>
                    <div className="font-bold text-white uppercase group-hover:text-[#00ff41] transition-colors">{company.name}</div>
                    <div className="text-[10px] text-[#00e5ff] uppercase">{company.country}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">${company.revenue_usd_billions}B</div>
                  <div className="w-24 h-1 bg-white/5 mt-1 overflow-hidden">
                    <div 
                      className="h-full bg-[#00ff41]" 
                      style={{ width: `${(company.revenue_usd_billions / maxRevenue) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Detail View */}
        <div className="w-full md:w-1/2">
          {selectedCompany ? (
            <div className="border border-[#00ff41]/40 bg-[#0a0a0a] p-6 space-y-6 sticky top-8">
              <header className="border-b border-[#00ff41]/20 pb-4">
                <div className="flex justify-between items-start">
                  <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{selectedCompany.name}</h2>
                  <div className="text-[10px] bg-[#00ff41]/20 text-[#00ff41] px-2 py-0.5 font-bold uppercase">{selectedCompany.country}</div>
                </div>
                <div className="flex gap-4 mt-2">
                  <div className="text-[10px] text-white/40">REVENUE: <span className="text-[#00ff41]">${selectedCompany.revenue_usd_billions}B</span></div>
                  <div className="text-[10px] text-white/40">WORKFORCE: <span className="text-[#00ff41]">{selectedCompany.employees.toLocaleString()}</span></div>
                </div>
              </header>

              <section className="space-y-2">
                <h4 className="text-[10px] text-white/40 uppercase font-bold tracking-widest leading-none">Specializations</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCompany.specializations.map(s => (
                    <span key={s} className="px-2 py-1 bg-[#00e5ff]/10 text-[#00e5ff] text-[10px] border border-[#00e5ff]/20">
                      {s}
                    </span>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="text-[10px] text-white/40 uppercase font-bold tracking-widest leading-none">Key Systems & Products</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedCompany.key_products.map(p => (
                    <div key={p} className="p-2 border border-[#00ff41]/10 bg-[#1a1a1a] text-xs text-white/80">
                      {p}
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="text-[10px] text-white/40 uppercase font-bold tracking-widest leading-none">Strategic Contracts</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] text-white/30 uppercase border-b border-[#00ff41]/10">
                      <tr>
                        <th className="pb-2">Client</th>
                        <th className="pb-2">Product</th>
                        <th className="pb-2 text-right">Value</th>
                        <th className="pb-2 text-right">Year</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {selectedCompany.major_contracts.map((c, i) => (
                        <tr key={i} className="group hover:bg-white/5">
                          <td className="py-2 text-[#00e5ff]">{c.client}</td>
                          <td className="py-2 text-white/70">{c.product}</td>
                          <td className="py-2 text-right text-[#00ff41]">${c.value_b}B</td>
                          <td className="py-2 text-right text-white/30">{c.year}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center border border-[#00ff41]/10 bg-[#0a0a0a] p-12 text-center text-white/30 italic">
              <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              SELECT A CONTRACTOR FROM THE LIST TO VIEW DETAILED BRIEFING
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DefenseIndustryPanel;
