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
      className="mb-6 hud-panel rounded-sm border border-hairline overflow-hidden"
      open={defaultOpen ?? failed.length > 0}
    >
      <summary className="cursor-pointer px-5 py-4 font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset">
        ENVIRONMENT SETUP WIZARD — {failed.length} item{failed.length === 1 ? '' : 's'} need attention
      </summary>
      <ol className="px-5 pb-5 space-y-3 list-decimal list-inside text-sm text-body/80">
        {checks.map((check) => (
          <li key={check.id} className={check.ok ? 'opacity-50' : ''}>
            <span className={check.ok ? 'text-accent-breeze' : 'text-accent-sunset'}>
              {check.ok ? '✓' : '○'} {check.label}
            </span>
            <span className="block text-xs text-body-mid ml-6 mt-0.5">{check.detail}</span>
            {check.href && !check.ok && (
              <Link href={check.href} className="text-[11px] text-accent-sunset ml-6 underline">
                Fix →
              </Link>
            )}
          </li>
        ))}
      </ol>
      <p className="px-5 pb-4 text-[11px] text-body-mid font-mono">
        See docs/LLM_SETUP.md and .env.example for full production checklist.
      </p>
    </details>
  );
}