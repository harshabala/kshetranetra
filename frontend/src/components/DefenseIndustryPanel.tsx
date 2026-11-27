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
    <div className="space-y-8 font-mono text-sm text-accent-breeze">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Left: Ranked List */}
        <div className="w-full md:w-1/2 space-y-4">
          <div className="flex justify-between items-center bg-canvas p-3 border border-hairline/20">
            <span className="text-xs uppercase text-accent-breeze">Industry Revenue</span>
            <span className="text-xl font-normal">${totalRevenue.toFixed(1)}B</span>
          </div>

          <input
            type="text"
            aria-label="Filter defense companies"
            placeholder="FILTER BY NAME / COUNTRY / SPEC..."
            className="w-full bg-canvas border border-hairline/30 p-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-hairline text-accent-breeze"
            onChange={(e) => setFilter(e.target.value)}
          />

          <div className="space-y-2 overflow-y-auto max-h-[600px] pr-2 custom-scrollbar">
            {filteredCompanies.map((company, idx) => (
              <div 
                key={company.name}
                role="button"
                tabIndex={0}
                aria-label={`Select company ${company.name}`}
                onClick={() => setSelectedCompany(company)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedCompany(company);
                  }
                }}
                className={`p-3 border transition-all cursor-pointer flex justify-between items-center group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${ selectedCompany?.name === company.name ? 'border-hairline bg-accent-breeze/10' : 'border-hairline/20 bg-canvas/50 hover:bg-accent-breeze/5' }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-body-mid">{idx + 1}</span>
                  <div>
                    <div className="font-normal text-ink uppercase group-hover:text-accent-breeze transition-colors">{company.name}</div>
                    <div className="text-[11px] text-accent-breeze uppercase">{company.country}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-normal">${company.revenue_usd_billions}B</div>
                  <div className="w-24 h-1 bg-white/5 mt-1 overflow-hidden">
                    <div 
                      className="h-full bg-accent-breeze" 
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
            <div className="border border-hairline/40 bg-canvas p-6 space-y-6 sticky top-8">
              <header className="border-b border-hairline/20 pb-4">
                <div className="flex justify-between items-start">
                  <h2 className="text-2xl font-normal text-ink uppercase tracking-tighter">{selectedCompany.name}</h2>
                  <div className="text-[11px] bg-accent-breeze/20 text-accent-breeze px-2 py-0.5 font-normal uppercase">{selectedCompany.country}</div>
                </div>
                <div className="flex gap-4 mt-2">
                  <div className="text-[11px] text-body-mid">REVENUE: <span className="text-accent-breeze">${selectedCompany.revenue_usd_billions}B</span></div>
                  <div className="text-[11px] text-body-mid">WORKFORCE: <span className="text-accent-breeze">{selectedCompany.employees.toLocaleString()}</span></div>
                </div>
              </header>

              <section className="space-y-2">
                <h4 className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm leading-none">Specializations</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedCompany.specializations.map(s => (
                    <span key={s} className="px-2 py-1 bg-accent-breeze/10 text-accent-breeze text-[11px] border border-hairline/20">
                      {s}
                    </span>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm leading-none">Key Systems & Products</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedCompany.key_products.map(p => (
                    <div key={p} className="p-2 border border-hairline/10 bg-canvas-card text-xs text-ink/80">
                      {p}
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-4">
                <h4 className="text-[11px] text-body-mid uppercase font-normal tracking-caption-mono-sm leading-none">Strategic Contracts</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[11px] text-body-mid uppercase border-b border-hairline/10">
                      <tr>
                        <th className="pb-2">Client</th>
                        <th className="pb-2">Product</th>
                        <th className="pb-2 text-right">Value</th>
                        <th className="pb-2 text-right">Year</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {selectedCompany.major_contracts.map((c, i) => (
                        <tr key={i} className="group hover:bg-canvas-soft">
                          <td className="py-2 text-accent-breeze">{c.client}</td>
                          <td className="py-2 text-ink/70">{c.product}</td>
                          <td className="py-2 text-right text-accent-breeze">${c.value_b}B</td>
                          <td className="py-2 text-right text-body-mid">{c.year}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center border border-hairline/10 bg-canvas p-12 text-center text-body-mid italic">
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
