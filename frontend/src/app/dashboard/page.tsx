'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';

export default function DashboardPage() {
  const [time, setTime] = useState("");

  useEffect(() => {
    setTime(new Date().toLocaleTimeString());
    const timer = setInterval(() => {
      setTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const stats = [
    { label: 'ACTIVE FLASHPOINTS', value: 12, color: 'text-[#ffbf00]' },
    { label: 'NUCLEAR STATUS', value: '12,121', color: 'text-[#00e5ff]' },
    { label: 'CYBER TIERS', value: 'TIER 2', color: 'text-[#ff0040]' },
    { label: 'UPTIME', value: '99.9%', color: 'text-[#00ff41]' },
  ];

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
    <PageWrapper title="COMMAND CENTER" subtitle="GEOPOLITICAL STRATEGIC DASHBOARD" stats={stats}>
      <div className="max-w-7xl mx-auto space-y-8">
        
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
            <div className="text-4xl font-bold text-white mb-2">12</div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="text-red-400">3 CRITICAL</span>
              <span className="text-orange-400">5 HIGH</span>
              <span className="text-yellow-400">4 ELEVATED</span>
            </div>
          </div>
          
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">NUCLEAR ARSENAL STATUS</h2>
            <div className="text-4xl font-bold text-white mb-2">12,121</div>
            <div className="text-xs text-gray-400">TOTAL GLOBAL WARHEADS ESTIMATED</div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">CYBER THREAT LEVEL</h2>
            <div className="text-4xl font-bold text-white mb-2 text-orange-500">TIER 2</div>
            <div className="text-xs text-red-400">ELEVATED ESPIONAGE ACTIVITY</div>
          </div>
        </div>

        {/* Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">RECENT WARGAME SCENARIOS</h2>
            <ul className="space-y-4">
              <li className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="text-white font-bold text-sm sm:text-base">South China Sea Blockade</span>
                <span className="text-xs font-bold text-orange-400 bg-orange-900/30 px-2 py-1 rounded">HARD</span>
              </li>
              <li className="flex justify-between items-center border-b border-white/5 pb-2">
                <span className="text-white font-bold text-sm sm:text-base">Baltic Incursion</span>
                <span className="text-xs font-bold text-yellow-400 bg-yellow-900/30 px-2 py-1 rounded">MEDIUM</span>
              </li>
              <li className="flex justify-between items-center">
                <span className="text-white font-bold text-sm sm:text-base">Himalayan Standoff</span>
                <span className="text-xs font-bold text-red-400 bg-red-900/30 px-2 py-1 rounded">EXTREME</span>
              </li>
            </ul>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <h2 className="text-sm text-gray-500 font-bold mb-4 tracking-widest">TOP DEFENSE BUDGETS</h2>
            <div className="space-y-3">
              {[
                { country: "USA", val: 877, pct: 100 },
                { country: "CHN", val: 292, pct: 33 },
                { country: "RUS", val: 86, pct: 10 },
                { country: "IND", val: 81, pct: 9 },
                { country: "GBR", val: 68, pct: 8 }
              ].map(item => (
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
