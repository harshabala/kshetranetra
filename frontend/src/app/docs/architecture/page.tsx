'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function ArchitectureDocs() {
  return (
    <PageWrapper title="SYSTEM ARCHITECTURE" subtitle="LOGICAL SCHEMATIC & KERNEL TOPOLOGY">
      <div className="max-w-4xl mx-auto space-y-16 pb-20 font-mono">
        <section className="space-y-6">
           <h3 className="text-xs font-black text-hud-amber uppercase tracking-widest border-b border-hud-amber/20 pb-2">Core Engine Logic</h3>
           <div className="p-8 border border-white/10 bg-black/40 text-center italic text-gray-700">
              [SYSTEM TOPOLOGY DIAGRAM OVERLAY]
           </div>
           <p className="text-[11px] text-gray-400 leading-relaxed italic">
              KshetraNetra operates on a distributed asynchronous kernel. The "World State" is maintained in a PostGIS-enabled PostgreSQL cluster, while kinetic projections are calculated in real-time via the LiteLLM-driven analysis bridge.
           </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-12 text-[11px]">
           <div className="space-y-4">
              <h4 className="text-[10px] text-white font-black uppercase tracking-widest">// DATA LAYER</h4>
              <ul className="space-y-2 text-gray-500">
                 <li>• <span className="text-white/60 font-bold">PostgreSQL 16:</span> Persistent storage of actors, doctrines, and historical logs.</li>
                 <li>• <span className="text-white/60 font-bold">Redis:</span> Transient state caching for reactive UI updates (DEFCON shifts).</li>
                 <li>• <span className="text-white/60 font-bold">SQLAlchemy:</span> ORM with strictly typed models for schema stability.</li>
              </ul>
           </div>
           <div className="space-y-4">
              <h4 className="text-[10px] text-white font-black uppercase tracking-widest">// ANALYSIS LAYER</h4>
              <ul className="space-y-2 text-gray-500">
                 <li>• <span className="text-white/60 font-bold">FastAPI:</span> High-concurrency event routing and asynchronous dispatch.</li>
                 <li>• <span className="text-white/60 font-bold">LiteLLM:</span> Provider-agnostic inference engine for strategic assessment.</li>
                 <li>• <span className="text-white/60 font-bold">Python 3.12:</span> Strict focus on type safety and SIMD-optimized math.</li>
              </ul>
           </div>
        </section>

        <section className="pt-8 border-t border-white/5 text-center">
           <div className="text-[9px] text-white/20 uppercase font-black tracking-widest">Version 1.0.4-STABLE // BUILD 2026.03.25</div>
        </section>
      </div>
    </PageWrapper>
  );
}
