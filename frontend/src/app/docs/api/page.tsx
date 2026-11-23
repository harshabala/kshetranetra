'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function DocsApiPage() {
  return (
    <PageWrapper title="API SPECIFICATION" subtitle="HEADLESS CORE INTEGRATION & DATA ENDPOINTS">
      <div className="max-w-4xl mx-auto space-y-12 pb-20 font-mono">
        <section className="space-y-4">
           <h3 className="text-xs font-normal text-accent-twilight uppercase tracking-caption-mono-sm border-b border-accent-twilight/20 pb-2">Authorization</h3>
           <p className="text-[11px] text-body leading-relaxed italic">
              All requests must include a `Bearer` token in the `Authorization` header. Simulation-level access requires clearance LEVEL 4 or higher.
           </p>
           <pre className="bg-canvas-soft/60 p-4 border border-hairline text-[11px] text-body-mid">
              Authorization: Bearer [JWT_SESSION_TOKEN]
           </pre>
        </section>

        <section className="space-y-8">
           <h3 className="text-xs font-normal text-ink uppercase tracking-caption-mono-sm border-b border-hairline pb-2">End-Points</h3>
           
           <div className="space-y-6">
              {[
                { method: 'GET', path: '/api/v1/scenario/active', desc: 'Retrieve current global scenario state and actor positions.' },
                { method: 'POST', path: '/api/v1/orders/kinetic', desc: 'Issue kinetic engagement orders to localized theaters.' },
                { method: 'PATCH', path: '/api/v1/defcon/override', desc: 'Manual system-wide alert level override.' }
              ].map((api) => (
                <div key={api.path} className="space-y-2 group">
                   <div className="flex gap-4 items-center">
                      <span className={`text-[11px] font-normal px-2 py-0.5 border ${ api.method === 'GET' ? 'text-ink border-accent-breeze/20' : api.method === 'POST' ? 'text-accent-twilight border-accent-twilight/20' : 'text-accent-sunset border-accent-sunset/20' }`}>{api.method}</span>
                      <code className="text-[11px] text-ink font-normal">{api.path}</code>
                   </div>
                   <p className="text-[11px] text-body-mid italic ml-14">{api.desc}</p>
                </div>
              ))}
           </div>
        </section>

        <section className="p-6 bg-white/5 border border-hairline rounded-sm">
           <h4 className="text-[11px] text-body-mid font-normal uppercase mb-2 tracking-caption-mono-sm">Rate Limiting</h4>
           <p className="text-[11px] text-ink/20 leading-relaxed italic">
              Standard API consumers are capped at 500 requests/minute. Priority nodes have unlimited throughput within the intranet boundary.
           </p>
        </section>
      </div>
    </PageWrapper>
  );
}
