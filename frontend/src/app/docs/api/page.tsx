'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function DocsApiPage() {
  return (
    <PageWrapper title="API SPECIFICATION" subtitle="HEADLESS CORE INTEGRATION & DATA ENDPOINTS">
      <div className="max-w-4xl mx-auto space-y-12 pb-20 font-mono">
        <section className="space-y-4">
           <h3 className="text-xs font-black text-[#00e5ff] uppercase tracking-widest border-b border-[#00e5ff]/20 pb-2">Authorization</h3>
           <p className="text-[11px] text-gray-400 leading-relaxed italic">
              All requests must include a `Bearer` token in the `Authorization` header. Simulation-level access requires clearance LEVEL 4 or higher.
           </p>
           <pre className="bg-black/60 p-4 border border-white/5 text-[10px] text-white/40">
              Authorization: Bearer [JWT_SESSION_TOKEN]
           </pre>
        </section>

        <section className="space-y-8">
           <h3 className="text-xs font-black text-white uppercase tracking-widest border-b border-white/10 pb-2">End-Points</h3>
           
           <div className="space-y-6">
              {[
                { method: 'GET', path: '/api/v1/scenario/active', desc: 'Retrieve current global scenario state and actor positions.' },
                { method: 'POST', path: '/api/v1/orders/kinetic', desc: 'Issue kinetic engagement orders to localized theaters.' },
                { method: 'PATCH', path: '/api/v1/defcon/override', desc: 'Manual system-wide alert level override.' }
              ].map((api) => (
                <div key={api.path} className="space-y-2 group">
                   <div className="flex gap-4 items-center">
                      <span className={`text-[10px] font-black px-2 py-0.5 border ${
                        api.method === 'GET' ? 'text-[#00ff41] border-[#00ff41]/20' : 
                        api.method === 'POST' ? 'text-[#00e5ff] border-[#00e5ff]/20' : 'text-[#ffbf00] border-[#ffbf00]/20'
                      }`}>{api.method}</span>
                      <code className="text-[11px] text-white font-bold">{api.path}</code>
                   </div>
                   <p className="text-[10px] text-gray-500 italic ml-14">{api.desc}</p>
                </div>
              ))}
           </div>
        </section>

        <section className="p-6 bg-white/5 border-l-4 border-white/20">
           <h4 className="text-[10px] text-white/40 font-black uppercase mb-2 tracking-widest">Rate Limiting</h4>
           <p className="text-[10px] text-white/20 leading-relaxed italic">
              Standard API consumers are capped at 500 requests/minute. Priority nodes have unlimited throughput within the intranet boundary.
           </p>
        </section>
      </div>
    </PageWrapper>
  );
}
