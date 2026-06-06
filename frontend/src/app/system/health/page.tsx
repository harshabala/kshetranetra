'use client';

import { useEffect, useState } from 'react';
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

function formatReseedSummary(results: Record<string, string>): string {
  return Object.entries(results)
    .map(([name, status]) => `${name} ${status === 'ok' ? '✓' : '✗'}`)
    .join(', ');
}

export default function SystemHealthPage() {
  const { user } = useAuth();
  const { success, warning, error: pushError } = useToasts();
  const [health, setHealth] = useState<{ status: string; database?: string } | null>(null);
  const [llm, setLlm] = useState<{ provider: string; model: string; api_key_set: boolean } | null>(null);
  const [ingestion, setIngestion] = useState<Array<{ source: string; status: string; error: string | null }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [reseeding, setReseeding] = useState(false);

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
      ok: health?.status === 'ok',
      detail: health?.status === 'ok' ? 'Backend health OK' : error ?? 'Cannot reach /api/health',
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
      ok: Boolean(llm?.api_key_set),
      detail: llm?.api_key_set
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
        <div className="mb-6 hud-panel rounded-2xl border border-[#00e5ff]/20 p-5 max-w-4xl">
          <div className="font-mono text-[9px] tracking-widest text-[#6a788c] mb-2">ADMIN</div>
          <p className="text-xs text-white/50 mb-4">
            Re-run domain seed loaders for nuclear, sanctions, bases, exercises, treaties, and force profiles.
          </p>
          <button
            type="button"
            onClick={handleReseedDomains}
            disabled={reseeding}
            className="px-4 py-2.5 bg-[#00e5ff]/10 border border-[#00e5ff]/30 text-[#00e5ff] text-[10px] font-black uppercase tracking-widest hover:bg-[#00e5ff]/20 transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {reseeding ? 'Reseeding…' : 'Reseed Domain Data'}
          </button>
        </div>
      )}
      {error && (
        <div className="mb-4 text-[#b84444] font-mono text-xs border border-[#b84444]/30 p-3 rounded">
          {error}
        </div>
      )}
      <div className="grid md:grid-cols-2 gap-4 max-w-4xl pb-16">
        <div className="hud-panel p-5 rounded-2xl">
          <div className="font-mono text-[9px] tracking-widest text-[#6a788c] mb-2">API</div>
          <div className={`text-xl font-bold ${health?.status === 'ok' ? 'text-[#00ff41]' : 'text-[#ffbf00]'}`}>
            {health?.status?.toUpperCase() ?? '—'}
          </div>
          {health?.database && (
            <div className="text-xs text-white/50 mt-1">DB: {health.database}</div>
          )}
        </div>
        <div className="hud-panel p-5 rounded-2xl">
          <div className="font-mono text-[9px] tracking-widest text-[#6a788c] mb-2">SIM ENGINE</div>
          <div className={`text-xl font-bold ${llm?.api_key_set ? 'text-[#00ff41]' : 'text-[#c9983a]'}`}>
            {llm?.api_key_set ? 'READY' : 'KEY REQUIRED'}
          </div>
          {llm && (
            <div className="text-xs text-white/50 mt-1">
              {llm.provider} / {llm.model}
            </div>
          )}
          <Link href="/settings/llm" className="text-[10px] text-[#c9983a] mt-2 inline-block underline">
            Configure
          </Link>
        </div>
        <div className="hud-panel p-5 rounded-2xl md:col-span-2">
          <div className="font-mono text-[9px] tracking-widest text-[#6a788c] mb-3">INGESTION (sample)</div>
          {ingestion.length === 0 ? (
            <p className="text-xs text-white/40">No ingestion rows or admin access required.</p>
          ) : (
            <ul className="space-y-1 text-xs font-mono">
              {ingestion.map((row) => (
                <li key={row.source} className="flex justify-between text-white/70">
                  <span>{row.source}</span>
                  <span className={row.status === 'ok' ? 'text-[#00ff41]' : 'text-[#ffbf00]'}>{row.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="text-[10px] text-white/40 font-mono max-w-4xl">
        Production deploy: set <code>NEXT_PUBLIC_API_URL</code>, <code>JWT_SECRET</code>, and LLM env vars in compose. See README and docs/HANDOFF.md.
      </p>
    </PageWrapper>
  );
}