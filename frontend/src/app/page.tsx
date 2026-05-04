'use client';

import { useState, useEffect } from 'react';
import DashboardOverview from '@/components/DashboardOverview';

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

const STATS = [
  { label: 'ACTIVE THEATERS', value: '7' },
  { label: 'INTEL FEEDS', value: '142' },
  { label: 'DEFCON LEVEL', value: '3' },
  { label: 'SIMULATIONS RUN', value: '2,847' },
] as const;

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0d0f15] text-[#ddd5c0]">

      {/* Classification bar */}
      <div className="w-full bg-[#b84444]/10 border-b border-[#b84444]/25 py-1.5 px-4 text-center">
        <span className="font-mono text-[9px] tracking-[0.30em] text-[#c9983a] uppercase">
          TOP SECRET // SI // TK // NOFORN
        </span>
        <span className="font-mono text-[9px] tracking-[0.30em] text-[#b84444]/70 uppercase ml-6">
          CLASSIFICATION: SENSITIVE COMPARTMENTED INFORMATION
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-8 py-8 space-y-8">

        {/* Header */}
        <header className="space-y-5">

          {/* Headline row */}
          <div className="flex items-baseline justify-between gap-6">
            <h1 className="font-serif italic text-[68px] md:text-[80px] font-bold leading-[0.9] text-[#f0e6cc]">
              KshetraNetra
            </h1>
            <ClockDisplay />
          </div>

          {/* Subtitle */}
          <p className="font-sans font-semibold text-[16px] tracking-[0.18em] uppercase text-[#6a788c]">
            Geopolitical Intelligence &amp; Simulation Platform
          </p>

          {/* Divider */}
          <div className="border-b border-[rgba(201,152,58,0.20)]" />

          {/* Quick-stats row */}
          <div className="flex flex-wrap gap-2">
            {STATS.map(({ label, value }) => (
              <div
                key={label}
                className="font-mono text-[10px] text-[#c9983a] border border-[#c9983a]/20 px-3 py-1 rounded-sm tracking-[0.08em]"
              >
                {label}:{' '}
                <span className="text-[#e8b84b] font-semibold">{value}</span>
              </div>
            ))}
          </div>

        </header>

        {/* Dashboard */}
        <DashboardOverview />

        {/* Footer */}
        <footer className="pt-6 border-t border-[rgba(201,152,58,0.08)]">
          <p className="font-mono text-[8px] text-[#3a4555] tracking-[0.22em] uppercase">
            STRATEGIC ASSET DISTRIBUTION NETWORK // ENCRYPTION: AES-256-GCM // ACCESS LOG ACTIVE
          </p>
        </footer>

      </div>
    </main>
  );
}
