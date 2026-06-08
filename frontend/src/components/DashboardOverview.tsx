'use client';

import React from 'react';
import GlobalStabilityIndex from './GlobalStabilityIndex';
import { ForceCompositionChart } from './ForceCompositionChart';
import IntelligenceTicker from './IntelligenceTicker';

const DashboardOverview: React.FC = () => {
  return (
    <div className="space-y-6">
      <IntelligenceTicker />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <section className="kn-card p-6">
            <div className="flex justify-between items-end mb-6">
              <div>
                <div className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid mb-1">
                  Strategic overview
                </div>
                <h2 className="font-sans text-display-sm font-normal tracking-display-sm text-ink leading-none">
                  Theater overview
                </h2>
              </div>
              <div className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-hostile">
                DEFCON 3
              </div>
            </div>
            <div className="aspect-video bg-canvas-soft border border-hairline flex items-center justify-center relative overflow-hidden rounded-sm">
              <div className="text-caption-mono-sm text-body-mid font-mono uppercase tracking-caption-mono-sm">
                War room map feed offline
              </div>
              <svg className="absolute inset-0 w-full h-full opacity-10" viewBox="0 0 100 100" aria-hidden>
                <path d="M0,50 Q25,25 50,50 T100,50" fill="none" stroke="#ffffff" strokeWidth="0.5" />
                <path d="M20,0 L80,100" fill="none" stroke="#ffffff" strokeWidth="0.2" />
                <circle cx="45" cy="30" r="1.5" fill="#e85d5d" />
                <circle cx="70" cy="60" r="1" fill="#ff7a17" />
              </svg>
            </div>
          </section>

          <GlobalStabilityIndex />
        </div>

        <div className="space-y-6">
          <section className="kn-card p-6 h-full">
            <div className="mb-6">
              <div className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid mb-1">
                Combat assessment
              </div>
              <h2 className="font-sans text-display-sm font-normal tracking-display-sm text-ink leading-none">
                Operational status
              </h2>
            </div>
            <div className="space-y-2">
              {[
                { label: 'Satellite coverage', val: '98%', status: 'green' },
                { label: 'Nuclear triad', val: 'STANDBY', status: 'amber' },
                { label: 'Cyber defense', val: 'ATTACK_LOCKED', status: 'red' }
              ].map((s, i) => (
                <div key={i} className="flex justify-between items-center text-body-sm py-2 border-b border-hairline/50 last:border-0">
                  <span className="font-mono text-body-mid">{s.label}</span>
                  <span className={`font-mono ${ s.status === 'green' ? 'text-accent-breeze' : s.status === 'amber' ? 'text-accent-sunset' : 'text-hostile' }`}>{s.val}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="kn-card p-6">
        <div className="mb-6">
          <div className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid mb-1">
            Combat assessment
          </div>
          <h2 className="font-sans text-display-sm font-normal tracking-display-sm text-ink leading-none">
            Force readiness
          </h2>
        </div>
        <ForceCompositionChart
          forces={[
            { country_code: 'USA', army: 480000, navy: 340000, air_force: 320000, special_forces: 50000, reserves: 800000 },
            { country_code: 'CHN', army: 970000, navy: 240000, air_force: 390000, special_forces: 30000, reserves: 510000 },
            { country_code: 'RUS', army: 550000, navy: 150000, air_force: 160000, special_forces: 20000, reserves: 2000000 }
          ]}
        />
      </section>
    </div>
  );
};

export default DashboardOverview;