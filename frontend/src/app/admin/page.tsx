'use client';

import React from 'react';
import Link from 'next/link';
import { formatApiError } from '@/lib/api-errors';
import { useApiData } from '@/hooks/useApiData';
import PageWrapper from '@/components/PageWrapper';
import Badge from '@/components/Badge';

const FALLBACK_DATA = {
  system_status: 'All systems operational',
  last_sync: new Date().toISOString(),
  llm_provider: 'litellm',
};

const ADMIN_LINKS = [
  {
    href: '/admin/domains',
    title: 'Domain Data Editor',
    description: 'CRUD console for nuclear, sanctions, bases, exercises, and treaties.',
    badge: 'DATA',
  },
  {
    href: '/admin/dashboard',
    title: 'Operations Dashboard',
    description: 'System metrics, simulation controls, and recent admin activity.',
    badge: 'OPS',
  },
  {
    href: '/admin/users',
    title: 'User Management',
    description: 'Operator clearance levels and access control hierarchy.',
    badge: 'ACL',
  },
  {
    href: '/admin/scenarios',
    title: 'Scenario Management',
    description: 'Bulk review, export, and cleanup of all platform scenarios.',
    badge: 'SCN',
  },
  {
    href: '/admin/logs',
    title: 'Audit Logs',
    description: 'Review system events and administrative action history.',
    badge: 'LOG',
  },
  {
    href: '/admin/wargame-telemetry',
    title: 'Wargame Telemetry',
    description: 'Per-session LLM, image, and video cost estimates across games.',
    badge: 'COST',
  },
  {
    href: '/admin/settings',
    title: 'Admin Settings',
    description: 'Platform configuration and governance controls.',
    badge: 'CFG',
  },
  {
    href: '/admin/wargame-learning',
    title: 'Learning outcomes',
    description: 'Aggregate comprehension, completion, and reflection metrics for tutorial sessions.',
    badge: 'LEARN',
  },
  {
    href: '/system/health',
    title: 'System Health',
    description: 'Health checks, ingestion status, and operational diagnostics.',
    badge: 'SYS',
  },
];

export default function AdminPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData('/api/admin', FALLBACK_DATA);

  return (
    <PageWrapper
      title="ADMIN CONSOLE"
      subtitle="SYSTEM GOVERNANCE HUB // DATA · USERS · OPERATIONS"
      isDemoData={isDemoData}
      error={apiError}
      loading={loading}
      stats={[
        { label: 'System Status', value: data?.system_status ?? FALLBACK_DATA.system_status, color: 'text-ink' },
        { label: 'Last Sync', value: (data?.last_sync ?? FALLBACK_DATA.last_sync).slice(0, 19), color: 'text-accent-twilight' },
        { label: 'LLM Provider', value: data?.llm_provider ?? FALLBACK_DATA.llm_provider, color: 'text-accent-sunset' },
      ]}
    >
      <div className="mx-auto max-w-7xl space-y-8 pb-20">
        {error && (
          <div className="font-mono text-[10px] uppercase text-hostile">
            SYSTEM_ERROR: {formatApiError(error)}
          </div>
        )}

        <section>
          <div className="mb-4 flex items-center gap-3">
            <h2 className="font-mono text-xs font-normal uppercase tracking-caption-mono-sm text-ink">
              Admin Modules
            </h2>
            <Badge label="AUTHORIZED" variant="success" />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {ADMIN_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group border border-hairline bg-canvas p-6 transition-all hover:border-hairline hover:bg-canvas-soft/60"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-mono text-sm font-normal uppercase tracking-wider text-ink group-hover:text-ink">
                    {link.title}
                  </h3>
                  <Badge label={link.badge} variant="info" />
                </div>
                <p className="font-mono text-[10px] normal-case leading-relaxed text-body-mid">
                  {link.description}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}