'use client';
import React from 'react';
import ApiErrorBanner from '@/components/ApiErrorBanner';
import DemoDataBadge from '@/components/DemoDataBadge';
import { Card, SectionHeader } from '@/components/ui';
import { ApiError } from '@/lib/api-errors';

interface PageWrapperProps {
  title: string;
  subtitle?: string;
  loading?: boolean;
  error?: string | ApiError | null;
  isDemoData?: boolean;
  children: React.ReactNode;
  stats?: Array<{ label: string; value: string | number; color?: string }>;
}

export default function PageWrapper({ title, subtitle, loading, error, isDemoData, children, stats }: PageWrapperProps) {
  return (
    <div className="min-h-screen bg-canvas text-body p-6 md:p-8">
      <div className="mb-8 pb-6 border-b border-hairline max-w-content mx-auto">
        <SectionHeader
          eyebrow="KSHETRA·NETRA // INTELLIGENCE SYSTEM"
          title={title}
          subtitle={subtitle}
          titleClassName="font-sans text-display-md md:text-display-lg font-normal tracking-display-md text-ink"
        />
      </div>

      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 max-w-content mx-auto">
          {stats.map((stat, i) => (
            <Card key={i} padding="none" className="px-4 py-3">
              <div className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid mb-1">
                {stat.label}
              </div>
              <div className={`font-sans text-display-xs font-normal ${stat.color || 'text-ink'}`}>
                {stat.value}
              </div>
            </Card>
          ))}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="flex items-center gap-3 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
            <div className="w-1.5 h-1.5 bg-ink rounded-full loading-dot-pulse" />
            Retrieving data
          </div>
        </div>
      )}

      {isDemoData && (
        <div className="mb-4 max-w-content mx-auto">
          <DemoDataBadge />
        </div>
      )}

      <div className="max-w-content mx-auto">
        <ApiErrorBanner error={error ?? null} />
      </div>

      {!loading && <div className="max-w-content mx-auto">{children}</div>}
    </div>
  );
}