'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_USERS = [
  { id: 'ALPHA-1', clearance: 'Level 5 (ADMIN)', status: 'ACTIVE' },
  { id: 'BRAVO-2', clearance: 'Level 3 (ANALYST)', status: 'ACTIVE' },
  { id: 'GHOST-9', clearance: 'Level 1 (GUEST)', status: 'LOCKED' }
];

export default function AdminUsers() {
  const { data: users, loading, error, apiError, isDemoData } = useApiData('/api/admin/users', FALLBACK_USERS);

  return (
    <PageWrapper title="USER MANAGEMENT" subtitle="ACCESS CONTROL & CLEARANCE HIERARCHY" isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8 pb-20">
        {loading && <div className="text-ink animate-pulse font-mono py-4">LOADING_DATA...</div>}
        {error && <div className="text-hostile font-mono py-4">SYSTEM_ERROR: {formatApiError(error)}</div>}
        <table className="w-full border-collapse font-mono text-[11px]">
          <thead>
            <tr className="border-b border-hairline text-body-mid uppercase tracking-caption-mono-sm">
              <th className="py-4 text-left font-normal">Operator</th>
              <th className="py-4 text-left font-normal">Clearance</th>
              <th className="py-4 text-left font-normal">Status</th>
              <th className="py-4 text-right font-normal">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(users ?? FALLBACK_USERS).map((u) => (
              <tr key={u.id} className="border-b border-hairline hover:bg-canvas-soft transition-all group">
                <td className="py-4 text-ink font-normal">{u.id}</td>
                <td className="py-4 text-body">{u.clearance}</td>
                <td className="py-4">
                  <span className={`px-2 py-0.5 border text-[11px] font-normal ${ u.status === 'ACTIVE' ? 'text-ink border-accent-breeze/20' : 'text-hostile border-hostile/20' }`}>{u.status}</span>
                </td>
                <td className="py-4 text-right">
                  <button className="text-accent-twilight hover:underline uppercase font-normal text-[11px] tracking-caption-mono-sm">Re-Auth</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageWrapper>
  );
}
