'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

const FALLBACK_STATS = [
  { label: 'ACTIVE FLASHPOINTS', value: 12, color: 'text-[#ffbf00]' },
  { label: 'NUCLEAR STATUS', value: '12,121', color: 'text-[#00e5ff]' },
  { label: 'CYBER TIERS', value: 'TIER 2', color: 'text-[#ff0040]' },
  { label: 'UPTIME', value: '99.9%', color: 'text-[#00ff41]' },
];

const FALLBACK_WARGAMES = [
  { name: 'South China Sea Blockade', difficulty: 'HARD', difficultyColor: 'text-orange-400', difficultyBg: 'bg-orange-900/30' },
  { name: 'Baltic Incursion', difficulty: 'MEDIUM', difficultyColor: 'text-yellow-400', difficultyBg: 'bg-yellow-900/30' },
  { name: 'Himalayan Standoff', difficulty: 'EXTREME', difficultyColor: 'text-red-400', difficultyBg: 'bg-red-900/30' },
];

const FALLBACK_BUDGETS = [
  { country: "USA", val: 877, pct: 100 },
  { country: "CHN", val: 292, pct: 33 },
  { country: "RUS", val: 86, pct: 10 },
  { country: "IND", val: 81, pct: 9 },
  { country: "GBR", val: 68, pct: 8 },
];

interface DashboardData {
  stats: typeof FALLBACK_STATS;
  wargames: typeof FALLBACK_WARGAMES;
  budgets: typeof FALLBACK_BUDGETS;
  flashpoints: { critical: number; high: number; elevated: number };
}

const FALLBACK_DASHBOARD: DashboardData = {
  stats: FALLBACK_STATS,
  wargames: FALLBACK_WARGAMES,
  budgets: FALLBACK_BUDGETS,
  flashpoints: { critical: 3, high: 5, elevated: 4 },
};

export default function DashboardPage() {
  const [time, setTime] = useState("");
  const { data: dashboard, loading, error, apiError, isDemoData } = useApiData<DashboardData>('/api/admin/dashboard', FALLBACK_DASHBOARD);

  useEffect(() => {
    setTime(new Date().toLocaleTimeString());
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = dashboard?.stats ?? FALLBACK_STATS;
  const wargames = dashboard?.wargames ?? FALLBACK_WARGAMES;
  const budgets = dashboard?.budgets ?? FALLBACK_BUDGETS;
  const flashpoints = dashboard?.flashpoints ?? FALLBACK_DASHBOARD.flashpoints;

  const quickNav = [
    { path: '/scenarios', label: 'Scenarios', desc: 'Active game states', icon: '🎮' },
    { path: '/map', label: 'Tactical Map', desc: 'Real-time globe map', icon: '🗺️' },
    { path: '/orbat', label: 'ORBAT', desc: 'Order of Battle', icon: '🛡️' },
    { path: '/inventory', label: 'Arsenal', desc: 'Military inventory', icon: '⚔️' },
    { path: '/alliances', label: 'Alliances', desc: 'Global pacts', icon: '🤝' },
    { path: '/analytics', label: 'Analytics', desc: 'Data metrics', icon: '📊' },
    { path: '/flashpoints', label: 'Flashpoints', desc: 'Hot conflict zones', icon: '⚠' },
    { path: '/nuclear', label: 'Nuclear', desc: 'Strategic warheads', icon: '☢' },
    { path: '/cyber', label: 'Cyber', desc: 'Digital battlefronts', icon: '▣' },
    { path: '/doctrines', label: 'Doctrines', desc: 'Military policies', icon: '📋' },
    { path: '/head-to-head', label: 'Head-to-Head', desc: 'Force comparison', icon: '⚡' },
    { path: '/supply-chains', label: 'Supply Chains', desc: 'Defense logistics', icon: '🔗' },
    { path: '/wargames', label: 'Wargames', desc: 'Simulated conflicts', icon: '⚔' },
    { path: '/intel', label: 'Intel', desc: 'Intelligence agencies', icon: '🔍' },
    { path: '/theaters', label: 'Theaters', desc: 'Operational zones', icon: '🗺' },
  ];

  return (
    <PageWrapper title="COMMAND CENTER" subtitle="GEOPOLITICAL STRATEGIC DASHBOARD" stats={stats} isDemoData={isDemoData} error={apiError}>
      <div className="max-w-7xl mx-auto space-y-8">

        {loading && (
          <div className="text-center py-4">
            <div className="text-xs text-cyan-400 animate-pulse tracking-widest">LOADING DASHBOARD DATA...</div>
          </div>
        )}

        {error && (
          <div className="text-center py-2">
            <div className="text-xs text-yellow-500 tracking-widest">USING CACHED DATA // API: {error}</div>
          </div>
        )}

        {/* Top bar */}
        <header className="flex flex-col md:flex-row items-center justify-between border-b border-white/10 pb-6 gap-4">
          <h1 className="text-3xl font-bold text-white tracking-wider">KSHETRANETRA COMMAND CENTER</h1>
          <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6">
            <div className="text-xl font-bold text-gray-400 min-w-[120px] text-right">{time}</div>
            <div className="flex items-center gap-2 px-3 py-1 bg-green-900/40 border border-green-500/50 rounded text-green-400 font-bold text-sm">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              SYSTEM ONLINE
            </div>
          </div>
        </header>

        {/* Row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">ACTIVE FLASHPOINTS</h2>
            <div className="text-4xl font-bold text-white mb-2">{flashpoints.critical + flashpoints.high + flashpoints.elevated}</div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-red-400">{flashpoints.critical} CRITICAL</span>
              <span className="text-orange-400">{flashpoints.high} HIGH</span>
              <span className="text-yellow-400">{flashpoints.elevated} ELEVATED</span>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">NUCLEAR ARSENAL STATUS</h2>
            <div className="text-4xl font-bold text-white mb-2">{stats.find(s => s.label === 'NUCLEAR STATUS')?.value ?? '12,121'}</div>
            <div className="text-xs text-gray-400">TOTAL GLOBAL WARHEADS ESTIMATED</div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">CYBER THREAT LEVEL</h2>
            <div className="text-4xl font-bold text-white mb-2 text-orange-500">{stats.find(s => s.label === 'CYBER TIERS')?.value ?? 'TIER 2'}</div>
            <div className="text-xs text-red-400">ELEVATED ESPIONAGE ACTIVITY</div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">RECENT WARGAME SCENARIOS</h2>
            <ul className="space-y-4">
              {wargames.map((wg, i) => (
                <li key={wg.name} className={`flex justify-between items-center ${i < wargames.length - 1 ? 'border-b border-white/5 pb-2' : ''}`}>
                  <span className="text-white font-bold text-sm sm:text-base">{wg.name}</span>
                  <span className={`text-xs font-bold ${wg.difficultyColor} ${wg.difficultyBg} px-2 py-1 rounded`}>{wg.difficulty}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">TOP DEFENSE BUDGETS</h2>
            <div className="space-y-3">
              {budgets.map(item => (
                <div key={item.country} className="flex items-center gap-4">
                  <div className="w-8 flex-shrink-0 font-bold text-sm text-gray-400">{item.country}</div>
                  <div className="flex-1 h-3 bg-white/5 rounded overflow-hidden">
                    <div className="h-full bg-blue-500/80" style={{ width: `${item.pct}%` }}></div>
                  </div>
                  <div className="w-16 flex-shrink-0 text-right text-sm text-white">${item.val}B</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Row 3 */}
        <div>
          <h2 className="text-sm text-gray-500 font-bold mb-6 tracking-widest">QUICK NAVIGATION</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {quickNav.map(nav => (
              <Link 
                key={nav.path} 
                href={nav.path}
                className="group bg-white/5 border border-white/10 rounded-lg p-4 hover:border-cyan-500/50 hover:shadow-[0_0_15px_rgba(0,255,255,0.1)] transition-all cursor-pointer"
              >
                <div className="text-2xl mb-2">{nav.icon}</div>
                <h3 className="font-bold text-white text-sm group-hover:text-cyan-400 transition-colors">{nav.label}</h3>
                <p className="text-xs text-gray-500 mt-1 truncate">{nav.desc}</p>
              </Link>
            ))}
          </div>
        </div>

      </div>
    </PageWrapper>
  );
}
