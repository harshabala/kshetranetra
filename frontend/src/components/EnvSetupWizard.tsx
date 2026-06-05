'use client';

import Link from 'next/link';

export interface EnvCheck {
  id: string;
  label: string;
  ok: boolean;
  detail: string;
  href?: string;
}

interface EnvSetupWizardProps {
  checks: EnvCheck[];
  defaultOpen?: boolean;
}

export default function EnvSetupWizard({ checks, defaultOpen }: EnvSetupWizardProps) {
  const failed = checks.filter((c) => !c.ok);
  if (failed.length === 0) return null;

  return (
    <details
      className="mb-6 hud-panel rounded-2xl border border-[#c9983a]/30 overflow-hidden"
      open={defaultOpen ?? failed.length > 0}
    >
      <summary className="cursor-pointer px-5 py-4 font-mono text-[11px] tracking-[0.28em] text-[#c9983a]">
        ENVIRONMENT SETUP WIZARD — {failed.length} item{failed.length === 1 ? '' : 's'} need attention
      </summary>
      <ol className="px-5 pb-5 space-y-3 list-decimal list-inside text-sm text-[#ddd5c0]/80">
        {checks.map((check) => (
          <li key={check.id} className={check.ok ? 'opacity-50' : ''}>
            <span className={check.ok ? 'text-[#00ff41]' : 'text-[#ffbf00]'}>
              {check.ok ? '✓' : '○'} {check.label}
            </span>
            <span className="block text-xs text-white/50 ml-6 mt-0.5">{check.detail}</span>
            {check.href && !check.ok && (
              <Link href={check.href} className="text-[10px] text-[#c9983a] ml-6 underline">
                Fix →
              </Link>
            )}
          </li>
        ))}
      </ol>
      <p className="px-5 pb-4 text-[10px] text-white/40 font-mono">
        See docs/LLM_SETUP.md and .env.example for full production checklist.
      </p>
    </details>
  );
}