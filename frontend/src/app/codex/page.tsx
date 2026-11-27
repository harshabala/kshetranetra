'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { EmptyState, Eyebrow } from '@/components/ui';
import {
  CODEX_ENTRIES,
  CODEX_GROUP_LABELS,
  CODEX_GROUP_ORDER,
  codexHref,
  groupCodexEntries,
  searchCodexEntries,
} from '@/lib/codex-catalog';

function CodexFromPlayBanner() {
  const searchParams = useSearchParams();
  if (searchParams.get('from') !== 'play') return null;
  return (
    <div className="rounded-sm border border-accent-breeze/30 bg-accent-breeze/5 px-4 py-3">
      <p className="font-mono text-[12px] uppercase tracking-caption-mono-sm text-accent-breeze">
        Reference only
      </p>
      <p className="mt-1 text-body-sm text-body-mid">
        Codex articles support your wargame — they are not required to play.{' '}
        <Link href="/play" className="text-accent-sunset underline">
          Return to Play
        </Link>
      </p>
    </div>
  );
}

export default function CodexPage() {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => searchCodexEntries(query), [query]);
  const grouped = useMemo(() => groupCodexEntries(filtered), [filtered]);

  return (
    <PageWrapper
      title="Codex"
      subtitle="Searchable reference library — forces, nuclear, cyber, domains, diplomacy, and history."
    >
      <div className="mb-8 space-y-4">
        <Suspense fallback={null}>
          <CodexFromPlayBanner />
        </Suspense>
        <Eyebrow>Reference library</Eyebrow>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl font-sans text-body-md text-body-mid">
            {CODEX_ENTRIES.length} articles across {CODEX_GROUP_ORDER.length} domains. Deep-dive
            encyclopedia pages open under <span className="font-mono text-ink">/codex/*</span>.
          </p>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search codex…"
            className="w-full max-w-md rounded-sm border border-hairline bg-canvas-soft px-4 py-2 font-mono text-sm text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-accent-breeze/50"
            aria-label="Search codex"
          />
        </div>
        {query ? (
          <p className="font-mono text-[11px] text-body-mid">
            {filtered.length} match{filtered.length === 1 ? '' : 'es'} for &ldquo;{query}&rdquo;
          </p>
        ) : null}
      </div>

      {query && filtered.length === 0 ? (
        <EmptyState
          title="No codex articles match your search"
          description={`Try a broader term than “${query}”, or browse all ${CODEX_ENTRIES.length} articles below.`}
          actionLabel="Clear search"
          onAction={() => setQuery('')}
        />
      ) : null}

      <div className="space-y-10 pb-16">
        {CODEX_GROUP_ORDER.map((group) => {
          const entries = grouped[group];
          if (!entries.length) return null;
          return (
            <section key={group}>
              <h2 className="mb-4 font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">
                {CODEX_GROUP_LABELS[group]}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {entries.map((entry) => (
                  <Link
                    key={entry.path}
                    href={codexHref(entry.path)}
                    className="group rounded-sm border border-hairline bg-canvas-soft px-4 py-3 transition hover:border-accent-breeze/40 hover:bg-accent-breeze/5"
                  >
                    <p className="font-sans text-body-md text-body group-hover:text-accent-breeze">
                      {entry.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-body-mid">{entry.path}</p>
                    <p className="mt-2 text-[11px] leading-relaxed text-body-mid">
                      {entry.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </PageWrapper>
  );
}