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

export default function LLMSettingsPage() {
  const { data, loading, apiError, isDemoData } = useApiData<LLMSettings>('/api/settings/llm');
  const [selectedProvider, setSelectedProvider] = useState<ProviderOption>('anthropic');

  const activeProvider = useMemo(() => {
    if (data?.provider && isProviderOption(data.provider)) {
      return data.provider;
    }
    return selectedProvider;
  }, [data?.provider, selectedProvider]);

  const providerConfig =
    PROVIDER_OPTIONS.find((option) => option.id === activeProvider) ?? PROVIDER_OPTIONS[0];

  const ready = data?.engine_ready ?? data?.api_key_set ?? false;
  const reachable = data?.reachable;
  const showReachableDot = reachable !== undefined;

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
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-2xl font-semibold text-white">
                {ready ? 'ENGINE READY' : 'API KEY REQUIRED'}
              </div>
              {showReachableDot && (
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1 text-[10px] font-mono tracking-widest text-white/70"
                  title={data.reachable_error ?? (reachable ? 'Provider reachable' : 'Provider unreachable')}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      reachable ? 'bg-hud-green shadow-[0_0_8px_rgba(0,255,65,0.6)]' : 'bg-hud-amber'
                    }`}
                    aria-hidden
                  />
                  {reachable ? 'PROVIDER REACHABLE' : 'PROVIDER UNREACHABLE'}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-white/60">
              Provider: <span className="text-[#e8b84b]">{data.provider}</span> · Model:{' '}
              <span className="text-[#e8b84b]">{data.model}</span>
            </p>
            {showReachableDot && !reachable && data.reachable_error && (
              <p className="mt-2 text-xs font-mono text-hud-amber/90">{data.reachable_error}</p>
            )}
          </div>

          <div className="hud-panel p-6 rounded-2xl space-y-4 text-sm text-[#ddd5c0]/80">
            <h2 className="font-mono text-[10px] tracking-[0.28em] text-[#c9983a]">CONFIGURE VIA ENVIRONMENT</h2>
            <p>
              Set these in <code className="text-[#c9983a]">docker-compose.yml</code> or backend{' '}
              <code className="text-[#c9983a]">.env</code>:
            </p>

            <label className="block space-y-2">
              <span className="font-mono text-[10px] tracking-[0.2em] text-white/50">PROVIDER TEMPLATE</span>
              <select
                value={activeProvider}
                onChange={(event) => setSelectedProvider(event.target.value as ProviderOption)}
                className="w-full rounded border border-white/10 bg-black/50 px-3 py-2 font-mono text-xs text-white focus:border-[#c9983a]/50 focus:outline-none"
              >
                {PROVIDER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <pre className="bg-black/50 border border-white/10 p-4 rounded text-xs text-hud-green overflow-x-auto">
              {providerConfig.envBlock}
            </pre>

            {providerConfig.note && <p>{providerConfig.note}</p>}
            <p>Restart the backend after changing variables.</p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/war-room"
                className="px-4 py-2 rounded border border-[#c9983a]/50 text-[#c9983a] text-xs font-mono tracking-widest hover:bg-[#c9983a]/10"
              >
                OPEN WAR ROOM
              </Link>
              {providerConfig.keyLink && (
                <a
                  href={providerConfig.keyLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded border border-hud-cyan/40 text-hud-cyan text-xs font-mono tracking-widest hover:bg-hud-cyan/10"
                >
                  {providerConfig.keyLink.label}
                </a>
              )}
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