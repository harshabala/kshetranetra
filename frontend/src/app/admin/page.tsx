'use client';

import React from 'react';

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] p-8 font-mono text-white">
      <h1 className="text-2xl font-bold text-[#00ff41] tracking-widest uppercase mb-8">
        ADMIN CONSOLE
      </h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="border border-white/10 p-6 bg-black/40">
          <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4">System Status</h2>
          <p className="text-xs text-white/50">All systems operational</p>
        </div>
        <div className="border border-white/10 p-6 bg-black/40">
          <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4">Data Ingestion</h2>
          <p className="text-xs text-white/50">Last sync: {new Date().toISOString()}</p>
        </div>
        <div className="border border-white/10 p-6 bg-black/40">
          <h2 className="text-sm font-bold text-amber-400 uppercase tracking-wider mb-4">LLM Configuration</h2>
          <p className="text-xs text-white/50">Provider: litellm</p>
        </div>
      </div>
    </div>
  );
}
