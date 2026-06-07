'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';
import type { AnalyticsOverview } from '@/lib/api';

const FALLBACK_STATS = [
  { label: 'SCENARIOS', value: '—', color: 'text-hud-cyan' },
  { label: 'COMPLETED RUNS', value: '—', color: 'text-hud-green' },
  { label: 'SIMULATION EVENTS', value: '—', color: 'text-hud-amber' },
  { label: 'AVG EVENTS/RUN', value: '—', color: 'text-hud-cyan' },
];

const FALLBACK_WARGAMES = [
  { name: 'South China Sea Blockade', difficulty: 'HARD', difficultyColor: 'text-orange-400', difficultyBg: 'bg-orange-900/30' },
  { name: 'Baltic Incursion', difficulty: 'MEDIUM', difficultyColor: 'text-yellow-400', difficultyBg: 'bg-yellow-900/30' },
  { name: 'Himalayan Standoff', difficulty: 'EXTREME', difficultyColor: 'text-red-400', difficultyBg: 'bg-red-900/30' },
];

const FALLBACK_BUDGETS = [
  { country: 'USA', val: 877, pct: 100 },
  { country: 'CHN', val: 292, pct: 33 },
  { country: 'RUS', val: 86, pct: 10 },
  { country: 'IND', val: 81, pct: 9 },
  { country: 'GBR', val: 68, pct: 8 },
];

const FALLBACK_FLASHPOINTS = { critical: 3, high: 5, elevated: 4 };

const quickNav = [
  { path: '/scenarios', label: 'Scenarios', desc: 'Active game states', code: 'SC' },
  { path: '/map', label: 'Tactical Map', desc: 'Real-time globe map', code: 'TM' },
  { path: '/orbat', label: 'ORBAT', desc: 'Order of Battle', code: 'OR' },
  { path: '/inventory', label: 'Arsenal', desc: 'Military inventory', code: 'AR' },
  { path: '/alliances', label: 'Alliances', desc: 'Global pacts', code: 'AL' },
  { path: '/analytics', label: 'Analytics', desc: 'Data metrics', code: 'AN' },
  { path: '/flashpoints', label: 'Flashpoints', desc: 'Hot conflict zones', code: 'FP' },
  { path: '/nuclear', label: 'Nuclear', desc: 'Strategic warheads', code: 'NU' },
  { path: '/cyber', label: 'Cyber', desc: 'Digital battlefronts', code: 'CY' },
  { path: '/doctrines', label: 'Doctrines', desc: 'Military policies', code: 'DO' },
  { path: '/head-to-head', label: 'Head-to-Head', desc: 'Force comparison', code: 'H2' },
  { path: '/supply-chains', label: 'Supply Chains', desc: 'Defense logistics', code: 'SC' },
  { path: '/wargames', label: 'Wargames', desc: 'Simulated conflicts', code: 'WG' },
  { path: '/intel', label: 'Intel', desc: 'Intelligence agencies', code: 'IN' },
  { path: '/theaters', label: 'Theaters', desc: 'Operational zones', code: 'TH' },
];

function buildStatsFromAnalytics(analytics: AnalyticsOverview | null) {
  if (!analytics) return FALLBACK_STATS;
  return [
    { label: 'SCENARIOS', value: analytics.total_scenarios, color: 'text-hud-cyan' },
    { label: 'COMPLETED RUNS', value: analytics.completed_runs, color: 'text-hud-green' },
    { label: 'SIMULATION EVENTS', value: analytics.total_events, color: 'text-hud-amber' },
    { label: 'AVG EVENTS/RUN', value: analytics.avg_events_per_run, color: 'text-hud-cyan' },
  ];
}

export default function DashboardPage() {
  const { data: analytics, loading, error, apiError, isDemoData } = useApiData<AnalyticsOverview>(
    '/api/analytics/overview',
  );

  const stats = useMemo(() => buildStatsFromAnalytics(analytics), [analytics]);
  const flashpoints = FALLBACK_FLASHPOINTS;

  return (
    <PageWrapper
      title="COMMAND CENTER"
      subtitle="GEOPOLITICAL STRATEGIC DASHBOARD"
      stats={stats}
      isDemoData={isDemoData}
      error={apiError}
      loading={loading}
    >
      <div className="max-w-7xl mx-auto space-y-8">
        {error && (
          <div className="text-center py-2">
            <div className="font-mono text-xs text-hud-amber tracking-widest">
              USING CACHED DATA // API: {error}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#0e1220] border border-[rgba(55,68,100,0.40)] rounded-lg p-6">
            <h2 className="font-mono text-sm text-[#6a788c] font-bold mb-4 tracking-widest">ACTIVE FLASHPOINTS</h2>
            <div className="text-4xl font-bold text-[#f0e6cc] mb-2">
              {flashpoints.critical + flashpoints.high + flashpoints.elevated}
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-red-400">{flashpoints.critical} CRITICAL</span>
              <span className="text-orange-400">{flashpoints.high} HIGH</span>
              <span className="text-yellow-400">{flashpoints.elevated} ELEVATED</span>
            </div>
          </div>

          <div className="bg-[#0e1220] border border-[rgba(55,68,100,0.40)] rounded-lg p-6">
            <h2 className="font-mono text-sm text-[#6a788c] font-bold mb-4 tracking-widest">TOTAL SCENARIOS</h2>
            <div className="text-4xl font-bold text-[#f0e6cc] mb-2">
              {analytics?.total_scenarios ?? '—'}
            </div>
            <div className="font-mono text-xs text-[#6a788c]">TENANT-SCOPED SIMULATION LIBRARY</div>
          </div>

          <div className="bg-[#0e1220] border border-[rgba(55,68,100,0.40)] rounded-lg p-6">
            <h2 className="font-mono text-sm text-[#6a788c] font-bold mb-4 tracking-widest">COMPLETED RUNS</h2>
            <div className="text-4xl font-bold text-[#f0e6cc] mb-2">
              {analytics?.completed_runs ?? '—'}
            </div>
            <div className="font-mono text-xs text-[#6a788c]">
              {analytics ? `${analytics.total_runs} total runs` : 'LIVE ANALYTICS'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#0e1220] border border-[rgba(55,68,100,0.40)] rounded-lg p-6">
            <h2 className="font-mono text-sm text-[#6a788c] font-bold mb-4 tracking-widest">RECENT WARGAME SCENARIOS</h2>
            <ul className="space-y-4">
              {FALLBACK_WARGAMES.map((wg, i) => (
                <li
                  key={wg.name}
                  className={`flex justify-between items-center ${i < FALLBACK_WARGAMES.length - 1 ? 'border-b border-[rgba(55,68,100,0.40)] pb-2' : ''}`}
                >
                  <span className="text-[#f0e6cc] font-bold text-sm sm:text-base">{wg.name}</span>
                  <span className={`text-xs font-bold ${wg.difficultyColor} ${wg.difficultyBg} px-2 py-1 rounded`}>
                    {wg.difficulty}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0e1220] border border-[rgba(55,68,100,0.40)] rounded-lg p-6">
            <h2 className="font-mono text-sm text-[#6a788c] font-bold mb-4 tracking-widest">TOP DEFENSE BUDGETS</h2>
            <div className="space-y-3">
              {FALLBACK_BUDGETS.map((item) => (
                <div key={item.country} className="flex items-center gap-4">
                  <div className="w-8 flex-shrink-0 font-bold text-sm text-[#6a788c]">{item.country}</div>
                  <div className="flex-1 h-3 bg-[#0d0f15] rounded overflow-hidden">
                    <div className="h-full bg-[#c9983a]/70" style={{ width: `${item.pct}%` }} />
                  </div>
                  <div className="w-16 flex-shrink-0 text-right text-sm text-[#f0e6cc]">${item.val}B</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h2 className="font-mono text-sm text-[#6a788c] font-bold mb-6 tracking-widest">QUICK NAVIGATION</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {quickNav.map((nav) => (
              <Link
                key={nav.path}
                href={nav.path}
                className="group bg-[#0e1220] border border-[rgba(55,68,100,0.40)] rounded-lg p-4 hover:border-[#c9983a]/50 hover:shadow-[0_0_15px_rgba(201,152,58,0.1)] transition-all cursor-pointer"
              >
                <div className="font-mono text-[10px] text-[#c9983a] font-bold mb-2">{nav.code}</div>
                <h3 className="font-bold text-[#f0e6cc] text-sm group-hover:text-[#c9983a] transition-colors">
                  {nav.label}
                </h3>
                <p className="text-xs text-[#6a788c] mt-1 truncate">{nav.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}