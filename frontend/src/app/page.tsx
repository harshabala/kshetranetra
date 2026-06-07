'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import DashboardOverview from '@/components/DashboardOverview';
import LiveCounters from '@/components/LiveCounters';
import { getPublicStats, type PublicStats } from '@/lib/api';
import { isApiError } from '@/lib/api-errors';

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
    <span className="font-mono text-[13px] text-[#ddd5c0]/50 tracking-[0.08em] tabular-nums" suppressHydrationWarning>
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
    <main className="min-h-screen bg-[#0d0f15] text-[#ddd5c0]">

      <div className="w-full bg-[#b84444]/10 border-b border-[#b84444]/25 py-1.5 px-4 text-center">
        <span className="font-mono text-[9px] tracking-[0.30em] text-[#c9983a] uppercase">
          TOP SECRET // SI // TK // NOFORN
        </span>
        <span className="font-mono text-[9px] tracking-[0.30em] text-[#b84444]/70 uppercase ml-6">
          CLASSIFICATION: SENSITIVE COMPARTMENTED INFORMATION
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8 space-y-8">

        <header className="space-y-5">
          <div className="flex items-baseline justify-between gap-6">
            <h1 className="font-serif italic text-[68px] md:text-[80px] font-bold leading-[0.9] text-[#f0e6cc]">
              KshetraNetra
            </h1>
            <ClockDisplay />
          </div>

          <p className="font-sans font-semibold text-[16px] tracking-[0.18em] uppercase text-[#6a788c]">
            Geopolitical Intelligence &amp; Simulation Platform
          </p>

          <div className="border-b border-[rgba(201,152,58,0.20)]" />

          <div className="flex flex-wrap gap-2 items-center">
            {statItems.map(({ label, value }) => (
              <div
                key={label}
                className="font-mono text-[10px] text-[#c9983a] border border-[#c9983a]/20 px-3 py-1 rounded-sm tracking-[0.08em]"
              >
                {label}:{' '}
                <span className="text-[#e8b84b] font-semibold">{value}</span>
              </div>
            ))}
            {statsError && (
              <span className="font-mono text-[9px] text-white/30">Live counts unavailable — backend offline</span>
            )}
          </div>

        </header>

        <LiveCounters />

        <DashboardOverview />

        <div className="mt-8 hud-panel rounded-3xl p-8 flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex-1 border-l-4 border-hud-amber pl-4 py-2">
            <p className="font-mono text-xs text-hud-amber tracking-widest uppercase mb-1">
              PRIMARY OPERATIONAL CAPABILITY
            </p>
            <h2 className="text-3xl font-semibold tracking-tighter text-white">
              Launch a Live Geopolitical Simulation
            </h2>
            <p className="mt-2 text-[#ddd5c0]/70 max-w-md">
              Describe any conflict in natural language. Watch the AI engine build the theater and run it
              step-by-step on the tactical map with live analyst chat.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/war-room"
              className="inline-flex items-center justify-center px-9 py-4 rounded-2xl bg-white text-black font-semibold tracking-[2px] text-sm hover:bg-[#c9983a] hover:text-black transition whitespace-nowrap"
            >
              NEW SCENARIO → WAR ROOM
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center justify-center px-6 py-3 rounded-2xl border border-[rgba(201,152,58,0.4)] text-[#c9983a] font-mono text-xs tracking-[0.15em] uppercase hover:bg-[#c9983a]/10 transition whitespace-nowrap"
            >
              CREATE ACCOUNT →
            </Link>
          </div>
        </div>

        <footer className="pt-6 border-t border-[rgba(201,152,58,0.08)] flex flex-wrap gap-4 justify-between items-center">
          <p className="font-mono text-[8px] text-[#3a4555] tracking-[0.22em] uppercase">
            STRATEGIC ASSET DISTRIBUTION NETWORK // ENCRYPTION: AES-256-GCM // ACCESS LOG ACTIVE
          </p>
          <Link href="/help" className="font-mono text-[9px] text-[#c9983a]/70 hover:text-[#c9983a] tracking-widest">
            CAPABILITY MATRIX →
          </Link>
        </footer>

      </div>
    </main>
  );
}