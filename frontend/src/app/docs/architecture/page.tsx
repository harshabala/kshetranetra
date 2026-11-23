'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function ArchitectureDocs() {
  return (
    <PageWrapper title="SYSTEM ARCHITECTURE" subtitle="LOGICAL SCHEMATIC & KERNEL TOPOLOGY">
      <div className="max-w-4xl mx-auto space-y-16 pb-20 font-mono">
        <section className="space-y-6">
           <h3 className="text-xs font-normal text-accent-sunset uppercase tracking-caption-mono-sm border-b border-accent-sunset/20 pb-2">Core Engine Logic</h3>
           <div className="p-8 border border-hairline bg-canvas-soft/40 text-center italic text-body-mid">
              [SYSTEM TOPOLOGY DIAGRAM OVERLAY]
           </div>
           <p className="text-[11px] text-body leading-relaxed italic">
              KshetraNetra operates on a distributed asynchronous kernel. The "World State" is maintained in a PostGIS-enabled PostgreSQL cluster, while kinetic projections are calculated in real-time via the LiteLLM-driven analysis bridge.
           </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-12 text-[11px]">
           <div className="space-y-4">
              <h4 className="text-[11px] text-ink font-normal uppercase tracking-caption-mono-sm">// DATA LAYER</h4>
              <ul className="space-y-2 text-body-mid">
                 <li>• <span className="text-ink/60 font-normal">PostgreSQL 16:</span> Persistent storage of actors, doctrines, and historical logs.</li>
                 <li>• <span className="text-ink/60 font-normal">Redis:</span> Transient state caching for reactive UI updates (DEFCON shifts).</li>
                 <li>• <span className="text-ink/60 font-normal">SQLAlchemy:</span> ORM with strictly typed models for schema stability.</li>
              </ul>
           </div>
           <div className="space-y-4">
              <h4 className="text-[11px] text-ink font-normal uppercase tracking-caption-mono-sm">// ANALYSIS LAYER</h4>
              <ul className="space-y-2 text-body-mid">
                 <li>• <span className="text-ink/60 font-normal">FastAPI:</span> High-concurrency event routing and asynchronous dispatch.</li>
                 <li>• <span className="text-ink/60 font-normal">LiteLLM:</span> Provider-agnostic inference engine for strategic assessment.</li>
                 <li>• <span className="text-ink/60 font-normal">Python 3.12:</span> Strict focus on type safety and SIMD-optimized math.</li>
              </ul>
           </div>
        </section>

        <section className="pt-8 border-t border-hairline text-center">
           <div className="text-[11px] text-ink/20 uppercase font-normal tracking-caption-mono-sm">Version 1.0.4-STABLE // BUILD 2026.03.25</div>
        </section>
      </div>
    </PageWrapper>
  );
}
