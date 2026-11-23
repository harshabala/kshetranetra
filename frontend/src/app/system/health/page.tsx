'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import EnvSetupWizard, { type EnvCheck } from '@/components/EnvSetupWizard';
import { useAuth } from '@/hooks/useAuth';
import { useToasts } from '@/hooks/useToasts';
import { getHealthStatus, getIngestionStatus, getLLMSettings } from '@/lib/api';
import { isApiError } from '@/lib/api-errors';
import { authFetchApi } from '@/lib/auth';

interface ReseedResponse {
  reseeded: Record<string, string>;
}

interface RecentLogsResponse {
  lines: string[];
}

function formatReseedSummary(results: Record<string, string>): string {
  return Object.entries(results)
    .map(([name, status]) => `${name} ${status === 'ok' ? '✓' : '✗'}`)
    .join(', ');
}

export default function SystemHealthPage() {
  const { user } = useAuth();
  const { success, warning, error: pushError } = useToasts();
  const [health, setHealth] = useState<{ status: string; database?: string } | null>(null);
  const [llm, setLlm] = useState<{
    provider: string;
    model: string;
    api_key_set: boolean;
    engine_ready?: boolean;
    reachable?: boolean;
  } | null>(null);
  const [ingestion, setIngestion] = useState<Array<{ source: string; status: string; error: string | null }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [reseeding, setReseeding] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(false);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getHealthStatus().catch((e) => {
        if (isApiError(e)) throw e;
        throw new Error(String(e));
      }),
      getLLMSettings().catch(() => null),
      getIngestionStatus().catch(() => []),
    ])
      .then(([h, l, i]) => {
        setHealth(h);
        setLlm(l);
        setIngestion(i.slice(0, 8));
      })
      .catch((e) => setError(isApiError(e) ? e.message : String(e)));
  }, []);

  const fetchRecentLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const response = await authFetchApi<RecentLogsResponse>('/api/admin/logs/recent');
      setLogLines(response.lines);
      setLogsError(null);
    } catch (err) {
      const message = isApiError(err) ? err.message : err instanceof Error ? err.message : 'Failed to load logs';
      setLogsError(message);
    } finally {
      setLogsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin' || !logsExpanded) {
      return undefined;
    }

    void fetchRecentLogs();
    const intervalId = window.setInterval(() => {
      void fetchRecentLogs();
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [user?.role, logsExpanded, fetchRecentLogs]);

  const handleReseedDomains = async () => {
    setReseeding(true);
    try {
      const response = await authFetchApi<ReseedResponse>('/api/admin/reseed-domains', {
        method: 'POST',
      });
      const summary = formatReseedSummary(response.reseeded);
      const allOk = Object.values(response.reseeded).every((status) => status === 'ok');
      const toast = { title: 'Domain reseed complete', message: `Reseeded: ${summary}` };
      if (allOk) {
        success(toast);
      } else {
        warning(toast);
      }
    } catch (err) {
      const message = isApiError(err) ? err.message : err instanceof Error ? err.message : 'Reseed failed';
      pushError({ title: 'Domain reseed failed', message });
    } finally {
      setReseeding(false);
    }
  };

  const envChecks: EnvCheck[] = [
    {
      id: 'api',
      label: 'API reachable',
      ok: health?.status === 'online',
      detail: health?.status === 'online' ? 'Backend health OK' : error ?? 'Cannot reach /api/health',
    },
    {
      id: 'db',
      label: 'Database connected',
      ok: health?.database === 'connected' || health?.database === 'ok',
      detail: health?.database ? `DB: ${health.database}` : 'Unknown — run via Docker Compose with Postgres',
    },
    {
      id: 'llm',
      label: 'Simulation engine (LLM key)',
      ok: Boolean(llm?.engine_ready ?? llm?.api_key_set),
      detail: (llm?.engine_ready ?? llm?.api_key_set)
        ? `${llm.provider} / ${llm.model}`
        : 'Set LLM_API_KEY or use Ollama locally',
      href: '/settings/llm',
    },
    {
      id: 'ingestion',
      label: 'Ingestion pipeline (optional)',
      ok: ingestion.length > 0 && ingestion.some((r) => r.status === 'ok'),
      detail:
        ingestion.length > 0
          ? `${ingestion.filter((r) => r.status === 'ok').length}/${ingestion.length} sources OK`
          : 'Enable ENABLE_EXTERNAL_ENRICHMENT and admin refresh',
      href: '/admin',
    },
  ];

  return (
    <PageWrapper title="System Health" subtitle="Backend, database, engine, ingestion">
      <EnvSetupWizard checks={envChecks} />
      {user?.role === 'admin' && (
        <div className="mb-6 hud-panel rounded-sm border border-accent-twilight/20 p-5 max-w-4xl">
          <div className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-2">ADMIN</div>
          <p className="text-xs text-body-mid mb-4">
            Re-run domain seed loaders for nuclear, sanctions, bases, exercises, treaties, and force profiles.
          </p>
          <button
            type="button"
            onClick={handleReseedDomains}
            disabled={reseeding}
            className="px-4 py-2.5 bg-accent-twilight/10 border border-accent-twilight/30 text-accent-twilight text-[11px] font-normal uppercase tracking-caption-mono-sm hover:bg-accent-twilight/20 transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {reseeding ? 'Reseeding…' : 'Reseed Domain Data'}
          </button>
        </div>
      )}
      {user?.role === 'admin' && (
        <div className="mb-6 hud-panel rounded-sm border border-hairline max-w-4xl overflow-hidden">
          <button
            type="button"
            onClick={() => setLogsExpanded((expanded) => !expanded)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-white/[0.02] transition-colors"
            aria-expanded={logsExpanded}
          >
            <div>
              <div className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-1">LIVE LOG</div>
              <div className="text-sm text-ink/80">Backend log tail (admin only)</div>
            </div>
            <div className="flex items-center gap-3">
              {logsExpanded && (
                <span className="font-mono text-[11px] tracking-caption-mono-sm text-accent-twilight/80">
                  {logsLoading ? 'POLLING…' : 'EVERY 5S'}
                </span>
              )}
              <span
                className="font-mono text-xs text-accent-sunset transition-transform"
                style={{ transform: logsExpanded ? 'rotate(90deg)' : 'rotate(0deg)' }}
                aria-hidden
              >
                ▶
              </span>
            </div>
          </button>

          {logsExpanded && (
            <div className="border-t border-hairline px-5 py-4">
              {logsError && (
                <div className="mb-3 text-hostile font-mono text-xs border border-hostile/30 p-3 rounded">
                  {logsError}
                </div>
              )}
              <div className="max-h-72 overflow-y-auto rounded border border-hairline bg-canvas-soft/50 p-3 font-mono text-[11px] leading-relaxed text-ink/90">
                {logLines.length === 0 ? (
                  <p className="text-body-mid">No log lines in buffer yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {logLines.map((line, index) => (
                      <li key={`${index}-${line.slice(0, 24)}`} className="whitespace-pre-wrap break-all">
                        {line}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      {error && (
        <div className="mb-4 text-hostile font-mono text-xs border border-hostile/30 p-3 rounded">
          {error}
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-4 max-w-4xl pb-16">
        <div className="hud-panel p-5 rounded-sm">
          <div className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-2">API</div>
          <div className={`text-xl font-normal ${health?.status === 'online' ? 'text-ink' : 'text-accent-sunset'}`}>
            {health?.status?.toUpperCase() ?? '—'}
          </div>
          {health?.database && (
            <div className="text-xs text-body-mid mt-1">DB: {health.database}</div>
          )}
        </div>
        <div className="hud-panel p-5 rounded-sm">
          <div className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-2">SIM ENGINE</div>
          <div className={`text-xl font-normal ${(llm?.engine_ready ?? llm?.api_key_set) ? 'text-ink' : 'text-accent-sunset'}`}>
            {(llm?.engine_ready ?? llm?.api_key_set) ? 'READY' : 'KEY REQUIRED'}
          </div>
          {llm && (
            <div className="text-xs text-body-mid mt-1">
              {llm.provider} / {llm.model}
            </div>
          )}
          <Link href="/settings/llm" className="text-[11px] text-accent-sunset mt-2 inline-block underline">
            Configure
          </Link>
        </div>
        <div className="hud-panel p-5 rounded-sm md:col-span-2">
          <div className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-3">INGESTION (sample)</div>
          {ingestion.length === 0 ? (
            <p className="text-xs text-body-mid">No ingestion rows or admin access required.</p>
          ) : (
            <ul className="space-y-1 text-xs font-mono">
              {ingestion.map((row) => (
                <li key={row.source} className="flex justify-between text-ink/70">
                  <span>{row.source}</span>
                  <span className={row.status === 'ok' ? 'text-ink' : 'text-accent-sunset'}>{row.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="text-[11px] text-body-mid font-mono max-w-4xl">
        Production deploy: set <code>NEXT_PUBLIC_API_URL</code>, <code>JWT_SECRET</code>, and LLM env vars in compose. See README and docs/HANDOFF.md.
      </p>
    </PageWrapper>
  );
}