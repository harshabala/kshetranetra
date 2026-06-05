'use client';

import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';

const CAPABILITIES = [
  { area: 'War Room', path: '/war-room', live: true, auth: true, notes: 'Full LLM simulation pipeline' },
  { area: 'Scenarios', path: '/scenarios', live: true, auth: true, notes: 'Create, clone, playback' },
  { area: 'Tactical Map', path: '/map', live: true, auth: true, notes: 'Layers, drawings, heatmap' },
  { area: 'Intel / ORBAT', path: '/intel', live: 'partial', auth: true, notes: 'Seed fallback when API empty' },
  { area: 'Nuclear', path: '/nuclear', live: 'partial', auth: true, notes: 'SIPRI seed + sim launch' },
  { area: 'Analytics', path: '/analytics', live: true, auth: true, notes: 'Tenant-scoped overview' },
  { area: 'Shared briefing', path: '/shared/[token]', live: true, auth: false, notes: 'Public read-only link' },
  { area: 'Admin', path: '/admin', live: true, auth: 'admin', notes: 'Ingestion refresh, bulk ops' },
] as const;

export default function HelpPage() {
  return (
    <PageWrapper title="Operator Help" subtitle="Capability matrix and setup paths">
      <div className="max-w-4xl space-y-8 pb-16">
        <section className="hud-panel p-6 rounded-2xl">
          <h2 className="font-mono text-[11px] tracking-[0.28em] text-[#c9983a] mb-4">QUICK START</h2>
          <ol className="list-decimal list-inside space-y-2 text-sm text-[#ddd5c0]/80">
            <li>
              <Link href="/register" className="text-[#c9983a] hover:underline">Register</Link> or{' '}
              <Link href="/login?next=/war-room" className="text-[#c9983a] hover:underline">sign in</Link>
            </li>
            <li>
              <Link href="/onboarding" className="text-[#c9983a] hover:underline">Run onboarding</Link> — account, engine check, tutorial
            </li>
            <li>
              Configure LLM via <Link href="/settings/llm" className="text-[#c9983a] hover:underline">in-app settings</Link> or backend env (see docs/LLM_SETUP.md)
            </li>
            <li>
              Launch a scenario from <Link href="/war-room" className="text-[#c9983a] hover:underline">War Room</Link>
            </li>
          </ol>
        </section>

        <section className="hud-panel p-6 rounded-2xl overflow-x-auto">
          <h2 className="font-mono text-[11px] tracking-[0.28em] text-[#c9983a] mb-4">CAPABILITY MATRIX</h2>
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="text-[#6a788c] border-b border-white/10">
                <th className="py-2 pr-4">Area</th>
                <th className="py-2 pr-4">Route</th>
                <th className="py-2 pr-4">Data</th>
                <th className="py-2 pr-4">Auth</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {CAPABILITIES.map((row) => (
                <tr key={row.path} className="border-b border-white/5 text-[#ddd5c0]/80">
                  <td className="py-3 pr-4 text-[#e8b84b]">{row.area}</td>
                  <td className="py-3 pr-4">
                    <Link href={row.path.replace('[token]', 'demo')} className="text-[#c9983a] hover:underline">
                      {row.path}
                    </Link>
                  </td>
                  <td className="py-3 pr-4">{String(row.live)}</td>
                  <td className="py-3 pr-4">{String(row.auth)}</td>
                  <td className="py-3">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-[10px] text-white/40">
            Pages with seed fallbacks show a DEMO DATA badge when the live API is unavailable.
          </p>
        </section>

        <section className="hud-panel p-6 rounded-2xl">
          <h2 className="font-mono text-[11px] tracking-[0.28em] text-[#c9983a] mb-4">PRODUCTION & HEALTH</h2>
          <ul className="space-y-2 text-sm text-[#ddd5c0]/80">
            <li>
              <Link href="/system/health" className="text-[#c9983a] hover:underline">System health dashboard</Link>
            </li>
            <li>
              <Link href="/settings" className="text-[#c9983a] hover:underline">Settings</Link> — LLM provider status
            </li>
          </ul>
        </section>
      </div>
    </PageWrapper>
  );
}