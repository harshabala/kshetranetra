'use client';

import React from 'react';
import PageWrapper from '@/components/PageWrapper';

export default function AdminUsers() {
  return (
    <PageWrapper title="USER MANAGEMENT" subtitle="ACCESS CONTROL & CLEARANCE HIERARCHY">
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        <table className="w-full border-collapse font-mono text-[11px]">
          <thead>
            <tr className="border-b border-white/10 text-gray-500 uppercase tracking-widest">
              <th className="py-4 text-left font-black">Operator</th>
              <th className="py-4 text-left font-black">Clearance</th>
              <th className="py-4 text-left font-black">Status</th>
              <th className="py-4 text-right font-black">Actions</th>
            </tr>
          </thead>
          <tbody>
            {[
              { id: 'ALPHA-1', clearance: 'Level 5 (ADMIN)', status: 'ACTIVE' },
              { id: 'BRAVO-2', clearance: 'Level 3 (ANALYST)', status: 'ACTIVE' },
              { id: 'GHOST-9', clearance: 'Level 1 (GUEST)', status: 'LOCKED' }
            ].map((u) => (
              <tr key={u.id} className="border-b border-white/5 hover:bg-white/5 transition-all group">
                <td className="py-4 text-white font-bold">{u.id}</td>
                <td className="py-4 text-gray-400">{u.clearance}</td>
                <td className="py-4">
                  <span className={`px-2 py-0.5 border text-[9px] font-black ${
                    u.status === 'ACTIVE' ? 'text-[#00ff41] border-[#00ff41]/20' : 'text-[#ff0040] border-[#ff0040]/20'
                  }`}>{u.status}</span>
                </td>
                <td className="py-4 text-right">
                  <button className="text-[#00e5ff] hover:underline uppercase font-black text-[9px] tracking-widest">Re-Auth</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageWrapper>
  );
}
