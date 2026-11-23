'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import { Button } from '@/components/ui';
import { useOpsLog } from '@/hooks/useOpsLog';
import type { OpsLogCategory, OpsLogLevel } from '@/lib/ops-log';

const LEVEL_STYLES: Record<OpsLogLevel, string> = {
  info: 'text-accent-breeze border-accent-breeze/30',
  success: 'text-accent-twilight border-accent-twilight/30',
  warn: 'text-accent-sunset border-accent-sunset/30',
  error: 'text-hostile border-hostile/30',
};

const CATEGORY_LABELS: Record<OpsLogCategory, string> = {
  nav: 'NAV',
  auth: 'AUTH',
  api: 'API',
  wargame: 'WARGAME',
  settings: 'SETTINGS',
  system: 'SYSTEM',
  ui: 'UI',
};

export default function OperationsLogPage() {
  const { entries, counts, clear, copyText, copyJson } = useOpsLog();
  const [levelFilter, setLevelFilter] = useState<OpsLogLevel | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<OpsLogCategory | 'all'>('all');
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return entries.filter((entry) => {
      if (levelFilter !== 'all' && entry.level !== levelFilter) return false;
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      return true;
    });
  }, [categoryFilter, entries, levelFilter]);

  async function handleCopy(mode: 'text' | 'json') {
    if (mode === 'text') {
      await copyText();
      setCopied('text');
    } else {
      await copyJson();
      setCopied('json');
    }
    window.setTimeout(() => setCopied(null), 2000);
  }

  return (
    <PageWrapper
      title="OPERATIONS LOG"
      subtitle="SITREP TRACE // USER ACTION & ERROR STREAM"
    >
      <div className="space-y-6 pb-20">
        <div className="kn-card p-4 font-mono text-[11px] text-body-mid leading-relaxed">
          Every navigation, settings change, wargame order, API call, and error is recorded here.
          Copy this log and share a screenshot when something fails — it shows the exact steps taken.
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="rounded border border-hostile/30 px-2 py-0.5 text-[11px] uppercase text-hostile">
              Errors {counts.error}
            </span>
            <span className="rounded border border-accent-sunset/30 px-2 py-0.5 text-[11px] uppercase text-accent-sunset">
              Warnings {counts.warn}
            </span>
            <span className="rounded border border-accent-breeze/30 px-2 py-0.5 text-[11px] uppercase text-accent-breeze">
              Info {counts.info}
            </span>
            <span className="rounded border border-accent-twilight/30 px-2 py-0.5 text-[11px] uppercase text-accent-twilight">
              Success {counts.success}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline-sm" type="button" onClick={() => void handleCopy('text')}>
              {copied === 'text' ? 'Copied' : 'Copy log'}
            </Button>
            <Button variant="outline-sm" type="button" onClick={() => void handleCopy('json')}>
              {copied === 'json' ? 'Copied JSON' : 'Copy JSON'}
            </Button>
            <Button variant="outline-sm" type="button" onClick={clear}>
              Clear log
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <FilterChip label="All levels" active={levelFilter === 'all'} onClick={() => setLevelFilter('all')} />
          {(['error', 'warn', 'info', 'success'] as const).map((level) => (
            <FilterChip
              key={level}
              label={level}
              active={levelFilter === level}
              onClick={() => setLevelFilter(level)}
            />
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <FilterChip label="All channels" active={categoryFilter === 'all'} onClick={() => setCategoryFilter('all')} />
          {(Object.keys(CATEGORY_LABELS) as OpsLogCategory[]).map((category) => (
            <FilterChip
              key={category}
              label={CATEGORY_LABELS[category]}
              active={categoryFilter === category}
              onClick={() => setCategoryFilter(category)}
            />
          ))}
        </div>

        <div className="hud-panel overflow-hidden">
          <div className="border-b border-hairline px-4 py-2 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
            Trace stream · {filtered.length} entries
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-3 font-mono text-[11px] leading-relaxed">
            {filtered.length === 0 ? (
              <p className="text-body-mid">No entries yet. Use the platform — actions will appear here.</p>
            ) : (
              filtered.map((entry) => (
                <div key={entry.id} className="border-b border-hairline/60 py-2 last:border-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-body-mid">{entry.ts.slice(11, 23)}</span>
                    <span className={`rounded border px-1.5 py-0.5 text-[11px] uppercase ${LEVEL_STYLES[entry.level]}`}>
                      {entry.level}
                    </span>
                    <span className="text-accent-sunset">{CATEGORY_LABELS[entry.category]}</span>
                    <span className="text-ink">{entry.action}</span>
                    {entry.path ? <span className="text-body-mid">@ {entry.path}</span> : null}
                  </div>
                  <p className="mt-1 text-body-sm text-ink">{entry.message}</p>
                  {entry.detail ? (
                    <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-all text-[11px] text-body-mid">
                      {JSON.stringify(entry.detail, null, 2)}
                    </pre>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </div>

        <p className="font-mono text-[11px] text-body-mid">
          Tip: after a failed wargame order, open this page and copy the log before refreshing.
          {' '}
          <Link href="/settings/simulation" className="text-accent-breeze underline">
            Simulation Engine
          </Link>
          {' · '}
          <Link href="/play" className="text-accent-breeze underline">
            Play
          </Link>
        </p>
      </div>
    </PageWrapper>
  );
}

function FilterChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-sm border px-2 py-1 font-mono text-[11px] uppercase tracking-caption-mono-sm transition ${
        active
          ? 'border-accent-breeze bg-accent-breeze/10 text-accent-breeze'
          : 'border-hairline text-body-mid hover:text-ink'
      }`}
    >
      {label}
    </button>
  );
}