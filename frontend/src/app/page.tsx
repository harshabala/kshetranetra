'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import DashboardOverview from '@/components/DashboardOverview';
import LiveCounters from '@/components/LiveCounters';
import { getPublicStats, type PublicStats } from '@/lib/api';
import { isApiError } from '@/lib/api-errors';
import { knClasses } from '@/lib/design-tokens';

function ClockDisplay() {
  const [time, setTime] = useState<string>('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const date = now.toISOString().split('T')[0];
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      setTime(`${date} // ${hh}:${mm}:${ss}`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="font-mono text-body-sm text-body-mid tabular-nums" suppressHydrationWarning>
      {time}
    </span>
  );
}

function formatStat(n: number | undefined, fallback: string): string {
  if (n == null || Number.isNaN(n)) return fallback;
  return n >= 1000 ? n.toLocaleString() : String(n);
}

export default function Home() {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [statsError, setStatsError] = useState(false);

  useEffect(() => {
    getPublicStats()
      .then(setStats)
      .catch((e) => {
        setStatsError(true);
        if (!isApiError(e)) console.warn('Home stats unavailable', e);
      });
  }, []);

  const statItems = stats
    ? [
        { label: 'ACTIVE THEATERS', value: formatStat(stats.active_theaters, '—') },
        { label: 'SCENARIOS', value: formatStat(stats.total_scenarios, '—') },
        { label: 'COMPLETED RUNS', value: formatStat(stats.completed_runs, '—') },
        { label: 'SIMULATION EVENTS', value: formatStat(stats.total_events, '—') },
      ]
    : statsError
      ? [
          { label: 'ACTIVE THEATERS', value: '—' },
          { label: 'SCENARIOS', value: '—' },
          { label: 'COMPLETED RUNS', value: '—' },
          { label: 'SIMULATION EVENTS', value: '—' },
        ]
      : [
          { label: 'ACTIVE THEATERS', value: '…' },
          { label: 'SCENARIOS', value: '…' },
          { label: 'COMPLETED RUNS', value: '…' },
          { label: 'SIMULATION EVENTS', value: '…' },
        ];

  return (
    <main className="min-h-screen bg-canvas text-body">

      <div className="w-full border-b border-hairline py-2 px-4 text-center">
        <span className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
          GEOPOLITICAL INTELLIGENCE &amp; SIMULATION PLATFORM
        </span>
      </div>

      <div className="max-w-content mx-auto px-6 md:px-8 py-8 md:py-16 space-y-12">

        <header className="space-y-6">
          <div className="flex items-baseline justify-between gap-6 flex-wrap">
            <h1 className="font-sans text-display-lg md:text-display-xl font-normal tracking-display-lg text-ink">
              KshetraNetra
            </h1>
            <ClockDisplay />
          </div>

          <p className="font-sans text-body-lg text-body max-w-2xl">
            LLM-powered geopolitical war simulation. Describe any conflict, build the theater, and run it step-by-step on the tactical map.
          </p>

          <div className="border-b border-hairline" />

          <div className="flex flex-wrap gap-2 items-center">
            {statItems.map(({ label, value }) => (
              <div
                key={label}
                className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid border border-hairline rounded-pill px-3 py-1"
              >
                {label}:{' '}
                <span className="text-ink">{value}</span>
              </div>
            ))}
            {statsError && (
              <span className="font-mono text-caption-mono-sm text-body-mid">
                Live counts unavailable — backend offline
              </span>
            )}
          </div>
        </header>

        <LiveCounters />

        <DashboardOverview />

        <div className="kn-card p-8 md:p-12 flex flex-col md:flex-row md:items-center gap-8">
          <div className="flex-1 space-y-3">
            <p className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink">
              PRIMARY OPERATIONAL CAPABILITY
            </p>
            <h2 className="font-sans text-display-sm font-normal tracking-display-sm text-ink">
              Launch a live geopolitical simulation
            </h2>
            <p className="text-body-md text-body max-w-md">
              Describe any conflict in natural language. Watch the AI engine build the theater and run it
              step-by-step on the tactical map with live analyst chat.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/war-room" className={knClasses.btnPrimary + ' px-8 py-3'}>
              New scenario → War Room
            </Link>
            <Link href="/register" className={knClasses.btnOutline}>
              Create account
            </Link>
          </div>
        </div>

        <footer className="pt-6 border-t border-hairline flex flex-wrap gap-4 justify-between items-center">
          <p className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
            Strategic asset distribution network
          </p>
          <Link href="/help" className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-ink hover:text-body">
            Capability matrix →
          </Link>
        </footer>

      </div>
    </main>
  );
}