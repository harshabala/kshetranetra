'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageWrapper from '@/components/PageWrapper';
import ApiErrorBanner from '@/components/ApiErrorBanner';
import { useApiData } from '@/hooks/useApiData';

type ProviderOption = 'anthropic' | 'openai' | 'gemini' | 'ollama';

interface LLMSettings {
  provider: string;
  model: string;
  api_key_set: boolean;
  engine_ready?: boolean;
  recognised?: boolean;
  reachable?: boolean;
  reachable_error?: string | null;
}

const PROVIDER_OPTIONS: Array<{
  id: ProviderOption;
  label: string;
  envBlock: string;
  keyLink?: { href: string; label: string };
  note?: string;
}> = [
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    envBlock: `LLM_PROVIDER=anthropic
LLM_MODEL=claude-sonnet-4-20250514
LLM_API_KEY=sk-ant-...`,
    keyLink: { href: 'https://console.anthropic.com/', label: 'GET ANTHROPIC API KEY' },
    note: 'Recommended for high-quality simulation reasoning.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    envBlock: `LLM_PROVIDER=openai
LLM_MODEL=gpt-4o
LLM_API_KEY=sk-...`,
    keyLink: { href: 'https://platform.openai.com/api-keys', label: 'GET OPENAI API KEY' },
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    envBlock: `LLM_PROVIDER=gemini
LLM_MODEL=gemini-2.0-flash
GEMINI_API_KEY=AIza...`,
    keyLink: { href: 'https://aistudio.google.com/apikey', label: 'GET GEMINI API KEY' },
    note: 'Fast and cost-effective. litellm reads GEMINI_API_KEY directly — do NOT use LLM_API_KEY for Gemini. Add GEMINI_API_KEY to your .env file, then run: docker compose restart backend',
  },
  {
    id: 'ollama',
    label: 'Ollama (local)',
    envBlock: `LLM_PROVIDER=ollama
LLM_MODEL=llama3.1
LLM_API_KEY=`,
    note: 'No API key required when Ollama is running locally on port 11434.',
  },
];

function isProviderOption(value: string): value is ProviderOption {
  return PROVIDER_OPTIONS.some((option) => option.id === value);
}

const FALLBACK_LLM: LLMSettings = {
  provider: 'gemini',
  model: 'gemini-2.0-flash',
  api_key_set: false,
  engine_ready: false,
};

export default function LLMSettingsPage() {
  const { data, loading, apiError, isDemoData } = useApiData<LLMSettings>('/api/settings/llm');
  const [selectedProvider, setSelectedProvider] = useState<ProviderOption>('gemini');
  const displayData = data ?? (!loading ? FALLBACK_LLM : null);

  const activeProvider = useMemo(() => {
    if (displayData?.provider && isProviderOption(displayData.provider)) {
      return displayData.provider;
    }
    return selectedProvider;
  }, [displayData?.provider, selectedProvider]);

  const providerConfig =
    PROVIDER_OPTIONS.find((option) => option.id === activeProvider) ?? PROVIDER_OPTIONS[0];

  const ready = displayData?.engine_ready ?? displayData?.api_key_set ?? false;
  const reachable = displayData?.reachable;
  const showReachableDot = reachable !== undefined;
  const hideAuthBanner = apiError?.code === 'AUTH_REQUIRED';

  return (
    <PageWrapper title="Simulation Engine" subtitle="LLM provider configuration for live runs" isDemoData={isDemoData}>
      {!hideAuthBanner && <ApiErrorBanner error={apiError} />}
      {loading && (
        <div className="font-mono text-[11px] text-accent-sunset animate-pulse">CHECKING ENGINE STATUS…</div>
      )}
      {!loading && displayData && (
        <div className="max-w-2xl space-y-6">
          <div
            className={`hud-panel p-6 rounded-sm border-l-4 ${ ready ? 'border-l-accent-breeze' : 'border-l-ink' }`}
          >
            <div className="font-mono text-[10px] tracking-caption-mono-sm text-accent-sunset mb-2">STATUS</div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-2xl font-normal text-ink">
                {ready ? 'ENGINE READY' : 'API KEY REQUIRED'}
              </div>
              {showReachableDot && (
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas-soft/30 px-3 py-1 text-[10px] font-mono tracking-caption-mono-sm text-ink/70"
                  title={displayData.reachable_error ?? (reachable ? 'Provider reachable' : 'Provider unreachable')}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${ reachable ? 'bg-accent-breeze' : 'bg-accent-sunset' }`}
                    aria-hidden
                  />
                  {reachable ? 'PROVIDER REACHABLE' : 'PROVIDER UNREACHABLE'}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-ink/60">
              Provider: <span className="text-accent-sunset-soft">{displayData.provider}</span> · Model:{' '}
              <span className="text-accent-sunset-soft">{displayData.model}</span>
            </p>
            {showReachableDot && !reachable && displayData.reachable_error && (
              <p className="mt-2 text-xs font-mono text-accent-sunset/90">{displayData.reachable_error}</p>
            )}
          </div>

          <div className="hud-panel p-6 rounded-sm space-y-4 text-sm text-body/80">
            <h2 className="font-mono text-[10px] tracking-caption-mono-sm text-accent-sunset">CONFIGURE VIA ENVIRONMENT</h2>
            <p>
              Set these in <code className="text-accent-sunset">docker-compose.yml</code> or backend{' '}
              <code className="text-accent-sunset">.env</code>:
            </p>

            <label className="block space-y-2">
              <span className="font-mono text-[10px] tracking-caption-mono-sm text-body-mid">PROVIDER TEMPLATE</span>
              <select
                value={activeProvider}
                onChange={(event) => setSelectedProvider(event.target.value as ProviderOption)}
                className="w-full rounded border border-hairline bg-canvas-soft/50 px-3 py-2 font-mono text-xs text-ink focus:border-white/25 focus:outline-none"
              >
                {PROVIDER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <pre className="bg-canvas-soft/50 border border-hairline p-4 rounded text-xs text-ink overflow-x-auto">
              {providerConfig.envBlock}
            </pre>

            {providerConfig.note && <p>{providerConfig.note}</p>}
            <p>Restart the backend after changing variables.</p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/war-room"
                className="px-4 py-2 rounded border border-white/25 text-accent-sunset text-xs font-mono tracking-caption-mono-sm hover:bg-canvas-soft"
              >
                OPEN WAR ROOM
              </Link>
              {providerConfig.keyLink && (
                <a
                  href={providerConfig.keyLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded border border-accent-twilight/40 text-accent-twilight text-xs font-mono tracking-caption-mono-sm hover:bg-accent-twilight/10"
                >
                  {providerConfig.keyLink.label}
                </a>
              )}
              <a
                href="https://github.com/BerriAI/litellm"
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded border border-white/20 text-ink/60 text-xs font-mono hover:bg-canvas-soft"
              >
                LITELLM DOCS
              </a>
            </div>
          </div>

          <p className="text-[10px] text-body-mid font-mono">
            Full guide: <code>docs/LLM_SETUP.md</code> in the repository (not served by Next.js).
          </p>
        </div>
      )}
    </PageWrapper>
  );
}