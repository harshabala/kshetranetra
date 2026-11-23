'use client';

import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';

type LiveLevel = true | 'partial' | false;

interface CapabilityRow {
  area: string;
  path: string;
  live: LiveLevel;
  auth: boolean | 'admin';
  notes: string;
}

const SIMULATE: CapabilityRow[] = [
  { area: 'Play — turn-based wargame', path: '/play', live: true, auth: true, notes: 'Primary product: hub → theater → decisions → AAR' },
  { area: 'War Room (advanced / legacy)', path: '/war-room', live: true, auth: true, notes: 'Analyst-grade live simulation — secondary to /play' },
  { area: 'Scenario library', path: '/scenarios', live: true, auth: true, notes: 'Create, clone, playback' },
  { area: 'Scenario forking', path: '/war-room', live: true, auth: true, notes: 'Clone active scenario from War Room or library' },
  { area: 'Branch comparison', path: '/compare', live: true, auth: true, notes: 'Multi-run diff (select from library)' },
  { area: 'PDF/Markdown export', path: '/war-room', live: true, auth: true, notes: 'Download PDF report or HTML replay after run completes' },
  { area: 'Tactical map (Leaflet)', path: '/map', live: true, auth: true, notes: 'Layers, drawings, heatmap' },
  { area: 'Analyst chat', path: '/war-room', live: true, auth: true, notes: 'Mid-simulation LLM analyst dialogue' },
  { area: 'Shared briefing links', path: '/shared/[token]', live: true, auth: false, notes: 'Public read-only briefing share' },
  { area: 'Multi-run batch simulation', path: '/scenarios/[id]/batch', live: true, auth: true, notes: 'Monte Carlo batch runs per scenario' },
  { area: 'Dashboard', path: '/dashboard', live: 'partial', auth: true, notes: 'API + seed widgets' },
  { area: 'Wargames', path: '/wargames', live: 'partial', auth: true, notes: 'Seed-driven scenarios' },
  { area: 'Flashpoints', path: '/flashpoints', live: 'partial', auth: true, notes: 'Active conflict seed' },
  { area: 'Templates', path: '/templates', live: true, auth: true, notes: 'Builtin + custom presets' },
];

const RESEARCH: CapabilityRow[] = [
  { area: 'Intel', path: '/intel', live: 'partial', auth: true, notes: 'Agencies seed + API' },
  { area: 'ORBAT', path: '/orbat', live: 'partial', auth: true, notes: 'Order of battle seed' },
  { area: 'Arsenal', path: '/inventory', live: true, auth: true, notes: 'Equipment DB + specs' },
  { area: 'Alliances', path: '/alliances', live: 'partial', auth: true, notes: 'Bloc relationships' },
  { area: 'Nuclear forces tracker', path: '/nuclear', live: 'partial', auth: true, notes: 'DB or JSON seed; War Room inject' },
  { area: 'Sanctions monitoring', path: '/sanctions', live: 'partial', auth: true, notes: 'Regime tracker' },
  { area: 'Cyber ops feed', path: '/cyber', live: 'partial', auth: true, notes: 'Capabilities + incidents' },
  { area: 'Space domain awareness', path: '/space-domain', live: 'partial', auth: true, notes: 'Orbital assets + SSA seed' },
  { area: 'Diplomatic relations matrix', path: '/diplomacy', live: 'partial', auth: true, notes: 'Bilateral posture tracker' },
  { area: 'Historical conflicts', path: '/history', live: false, auth: true, notes: 'Static conflict archive' },
  { area: 'Strategic calculator', path: '/calculator', live: false, auth: true, notes: 'Static force-ratio estimator' },
  { area: 'Escalation ladder', path: '/escalation', live: false, auth: true, notes: 'Static escalation reference' },
  { area: 'Force browser', path: '/force-browser', live: 'partial', auth: true, notes: 'Unit and equipment browser' },
  { area: 'Doctrines', path: '/doctrines', live: 'partial', auth: true, notes: 'Doctrine library seed' },
  { area: 'Head-to-head', path: '/head-to-head', live: 'partial', auth: true, notes: 'Equipment comparisons' },
  { area: 'Supply chains', path: '/supply-chains', live: 'partial', auth: true, notes: 'Chokepoints + hubs' },
  { area: 'Submarines', path: '/submarines', live: 'partial', auth: true, notes: 'Fleet seed' },
  { area: 'Air ops', path: '/air-ops', live: 'partial', auth: true, notes: 'ATO board seed' },
  { area: 'Events', path: '/events', live: 'partial', auth: true, notes: 'Geopolitical event feed' },
];

const SYSTEM: CapabilityRow[] = [
  { area: 'Analytics dashboard', path: '/analytics', live: true, auth: true, notes: 'Tenant-scoped overview' },
  { area: 'Admin domain editor', path: '/admin/domains', live: true, auth: 'admin', notes: 'Domain data ingestion editor' },
  { area: 'System health monitor', path: '/system/health', live: true, auth: true, notes: 'API, DB, engine, ingestion' },
  { area: 'Settings / LLM config', path: '/settings/llm', live: true, auth: true, notes: 'Provider status' },
  { area: 'Desktop notifications', path: '/settings/notifications', live: true, auth: true, notes: 'Push + in-app alerts' },
  { area: 'Keyboard shortcuts', path: '/help', live: false, auth: true, notes: 'Press ? for shortcut overlay' },
  { area: 'Onboarding tour', path: '/onboarding', live: false, auth: true, notes: 'Account → engine → Play' },
  { area: 'Admin system', path: '/admin', live: true, auth: 'admin', notes: 'Ingestion refresh, bulk ops' },
];

const CAPABILITY_SECTIONS = [
  { title: 'SIMULATE', rows: SIMULATE },
  { title: 'RESEARCH', rows: RESEARCH },
  { title: 'SYSTEM', rows: SYSTEM },
];

function liveLabel(live: LiveLevel): string {
  if (live === true) return 'live';
  if (live === 'partial') return 'partial';
  return 'static';
}

export default function HelpPage() {
  return (
    <PageWrapper title="Operator Help" subtitle="Capability matrix and setup paths">
      <div className="max-w-4xl space-y-8 pb-16">
        <section className="hud-panel p-6 rounded-sm">
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-4">QUICK START</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-body/80">
            <li>
              <Link href="/register" className="text-accent-sunset hover:underline">Register</Link> or{' '}
              <Link href="/login?next=/play" className="text-accent-sunset hover:underline">sign in</Link>
            </li>
            <li>
              Open <Link href="/play" className="text-accent-sunset hover:underline">Play</Link> — Errant Missile is pre-selected; use Composer for zero-config starts
            </li>
            <li>
              Optional: configure LLM via <Link href="/settings/llm" className="text-accent-sunset hover:underline">in-app settings</Link> (see docs/LLM_SETUP.md)
            </li>
            <li>
              Advanced analysts: <Link href="/war-room" className="text-accent-sunset hover:underline">War Room legacy simulation</Link>
            </li>
          </ol>
        </section>

        {CAPABILITY_SECTIONS.map((section) => (
          <section key={section.title} className="hud-panel p-6 rounded-sm overflow-x-auto">
            <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-4">{section.title}</h2>
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="text-body-mid border-b border-hairline">
                  <th className="py-2 pr-4">Area</th>
                  <th className="py-2 pr-4">Route</th>
                  <th className="py-2 pr-4">Data</th>
                  <th className="py-2 pr-4">Auth</th>
                  <th className="py-2">Notes</th>
                </tr>
              </thead>
              <tbody>
                {section.rows.map((row) => (
                  <tr key={`${section.title}-${row.area}`} className="border-b border-hairline text-body/80">
                    <td className="py-3 pr-4 text-accent-sunset-soft">{row.area}</td>
                    <td className="py-3 pr-4">
                      <Link href={row.path.replace(/\[[^\]]+\]/g, 'demo')} className="text-accent-sunset hover:underline">
                        {row.path}
                      </Link>
                    </td>
                    <td className="py-3 pr-4">{liveLabel(row.live)}</td>
                    <td className="py-3 pr-4">{String(row.auth)}</td>
                    <td className="py-3">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}

        <p className="text-[11px] text-body-mid font-mono">
          Pages with seed fallbacks show a DEMO DATA badge when the live API is unavailable. 120+ domain routes use useApiData; see docs/IMPLEMENTATION_TRACKER.md.
        </p>

        <section className="hud-panel p-6 rounded-sm">
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-4">PRODUCTION & HEALTH</h2>
          <ul className="space-y-2 text-sm text-body/80">
            <li>
              <Link href="/system/health" className="text-accent-sunset hover:underline">System health dashboard</Link>
            </li>
            <li>
              <Link href="/settings" className="text-accent-sunset hover:underline">Settings</Link> — LLM provider status
            </li>
            <li>
              Run <code className="text-ink/60">scripts/verify-stack.sh</code> and <code className="text-ink/60">scripts/docker-smoke.sh</code>
            </li>
          </ul>
        </section>

        <section className="hud-panel p-6 rounded-sm" aria-label="Acknowledgements and credits">
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-4">ACKNOWLEDGEMENTS & CREDITS</h2>
          <p className="text-xs font-mono text-body/80 leading-relaxed">
            Components by{' '}
            <a
              href="https://rareui.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent-sunset underline hover:text-accent-sunset/80"
            >
              Rare UI (rareui.com)
            </a>
            : Tactical WebGL fluid orb visualization used for strategic escalation and nuclear release gate telemetry.
          </p>
        </section>
      </div>
    </PageWrapper>
  );
}