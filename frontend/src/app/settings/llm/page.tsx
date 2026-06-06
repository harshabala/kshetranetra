'use client';

import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import ApiErrorBanner from '@/components/ApiErrorBanner';
import { useApiData } from '@/hooks/useApiData';

interface LLMSettings {
  provider: string;
  model: string;
  api_key_set: boolean;
}

export default function LLMSettingsPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData<LLMSettings>('/api/settings/llm');

  const ready = data?.api_key_set ?? false;

  return (
    <PageWrapper title="Simulation Engine" subtitle="LLM provider configuration for live runs" isDemoData={isDemoData}>
      <ApiErrorBanner error={apiError} />
      {loading && (
        <div className="font-mono text-[11px] text-[#c9983a] animate-pulse">CHECKING ENGINE STATUS…</div>
      )}
      {!loading && data && (
        <div className="max-w-2xl space-y-6">
          <div
            className={`hud-panel p-6 rounded-2xl border-l-4 ${
              ready ? 'border-l-hud-green' : 'border-l-[#c9983a]'
            }`}
          >
            <div className="font-mono text-[10px] tracking-[0.28em] text-[#c9983a] mb-2">STATUS</div>
            <div className="text-2xl font-semibold text-white">
              {ready ? 'ENGINE READY' : 'API KEY REQUIRED'}
            </div>
            <p className="mt-2 text-sm text-white/60">
              Provider: <span className="text-[#e8b84b]">{data.provider}</span> · Model:{' '}
              <span className="text-[#e8b84b]">{data.model}</span>
            </p>
          </div>

          <div className="hud-panel p-6 rounded-2xl space-y-4 text-sm text-[#ddd5c0]/80">
            <h2 className="font-mono text-[10px] tracking-[0.28em] text-[#c9983a]">CONFIGURE VIA ENVIRONMENT</h2>
            <p>Set these in <code className="text-[#c9983a]">docker-compose.yml</code> or backend <code className="text-[#c9983a]">.env</code>:</p>
            <pre className="bg-black/50 border border-white/10 p-4 rounded text-xs text-hud-green overflow-x-auto">
{`LLM_PROVIDER=anthropic
LLM_MODEL=claude-sonnet-4-20250514
LLM_API_KEY=sk-...`}
            </pre>
            <p>Restart the backend after changing variables. Claude or OpenAI is recommended for enrichment quality.</p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/war-room"
                className="px-4 py-2 rounded border border-[#c9983a]/50 text-[#c9983a] text-xs font-mono tracking-widest hover:bg-[#c9983a]/10"
              >
                OPEN WAR ROOM
              </Link>
              <a
                href="https://github.com/BerriAI/litellm"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded border border-white/20 text-white/60 text-xs font-mono hover:bg-white/5"
              >
                LITELLM DOCS
              </a>
            </div>
          </div>

          <p className="text-[10px] text-white/40 font-mono">
            Full guide: <code>docs/LLM_SETUP.md</code> in the repository (not served by Next.js).
          </p>
        </div>
      )}
    </PageWrapper>
  );
}