'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import ApiErrorBanner from '@/components/ApiErrorBanner';
import LLMDegradationBanner from '@/components/LLMDegradationBanner';
import { useApiData } from '@/hooks/useApiData';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import LLMModelPicker from '@/components/LLMModelPicker';
import {
  applyRecommendedLLMModel,
  scanLLMModels,
  testLLMSettings,
  updateLLMSettings,
  type LLMCatalogResponse,
  type LLMSettingsResponse,
} from '@/lib/api';
import { opsLog } from '@/lib/ops-log';

type ProviderOption =
  | 'anthropic' | 'openai' | 'gemini' | 'ollama' | 'composer'
  | 'openrouter' | 'groq' | 'nvidia' | 'together' | 'mistral';

type ProviderModelEntry = { id: string; label: string };

const PROVIDER_OPTIONS: Array<{
  id: ProviderOption;
  label: string;
  defaultModel: string;
  defaultBaseUrl?: string;
  models: ProviderModelEntry[];
  keyLink?: { href: string; label: string };
  note?: string;
  free?: boolean;
  recommended?: boolean;
}> = [
  // ── Recommended: one key unlocks every free model ──────────────────────────
  {
    id: 'openrouter',
    label: 'OpenRouter — one key, all free models (recommended)',
    defaultModel: 'meta-llama/llama-3.1-8b-instruct:free',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    models: [
      { id: 'meta-llama/llama-3.1-8b-instruct:free', label: 'Llama 3.1 8B (free)' },
      { id: 'meta-llama/llama-3.2-3b-instruct:free', label: 'Llama 3.2 3B (free)' },
      { id: 'mistralai/mistral-7b-instruct:free', label: 'Mistral 7B (free)' },
      { id: 'google/gemma-2-9b-it:free', label: 'Gemma 2 9B (free)' },
      { id: 'qwen/qwen-2.5-7b-instruct:free', label: 'Qwen 2.5 7B (free)' },
      { id: 'microsoft/phi-3-mini-128k-instruct:free', label: 'Phi-3 Mini 128k (free)' },
    ],
    keyLink: { href: 'https://openrouter.ai/keys', label: 'Get free OpenRouter key (30s)' },
    note: 'Set this key once and switch between 50+ free models with no further setup. Models ending in ":free" never bill.',
    free: true,
    recommended: true,
  },
  // ── Paid / bring-your-own-key ──────────────────────────────────────────────
  {
    id: 'anthropic',
    label: 'Anthropic (Claude)',
    defaultModel: 'claude-sonnet-4-20250514',
    models: [
      { id: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
      { id: 'claude-3-7-sonnet-20250219', label: 'Claude 3.7 Sonnet' },
      { id: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
      { id: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
      { id: 'claude-opus-4-20250514', label: 'Claude Opus 4' },
    ],
    keyLink: { href: 'https://console.anthropic.com/', label: 'Get Anthropic API key' },
    note: 'Recommended for high-quality simulation reasoning.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4o',
    models: [
      { id: 'gpt-4o', label: 'GPT-4o' },
      { id: 'gpt-4o-mini', label: 'GPT-4o Mini' },
      { id: 'o1-mini', label: 'o1 Mini' },
      { id: 'o3-mini', label: 'o3 Mini' },
    ],
    keyLink: { href: 'https://platform.openai.com/api-keys', label: 'Get OpenAI API key' },
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    models: [
      { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
      { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite' },
      { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
    ],
    keyLink: { href: 'https://aistudio.google.com/apikey', label: 'Get Gemini API key' },
    note: 'Add a secondary key for automatic failover when primary quota is exhausted.',
  },
  {
    id: 'groq',
    label: 'Groq (free tier)',
    defaultModel: 'llama-3.3-70b-versatile',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    models: [
      { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile' },
      { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant' },
      { id: 'llama3-8b-8192', label: 'Llama 3 8B' },
      { id: 'mixtral-8x7b-32768', label: 'Mixtral 8x7B' },
      { id: 'gemma2-9b-it', label: 'Gemma 2 9B' },
    ],
    keyLink: { href: 'https://console.groq.com/keys', label: 'Get Groq API key' },
    note: 'Extremely fast inference — 14,400 free requests/day. Great for real-time simulation streaming.',
    free: true,
  },
  {
    id: 'nvidia',
    label: 'NVIDIA NIM (free credits)',
    defaultModel: 'meta/llama-3.1-8b-instruct',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    models: [
      { id: 'meta/llama-3.1-8b-instruct', label: 'Llama 3.1 8B' },
      { id: 'meta/llama-3.1-70b-instruct', label: 'Llama 3.1 70B' },
      { id: 'mistralai/mistral-7b-instruct-v0.3', label: 'Mistral 7B v0.3' },
      { id: 'microsoft/phi-3-mini-128k-instruct', label: 'Phi-3 Mini 128k' },
      { id: 'google/gemma-2-9b-it', label: 'Gemma 2 9B' },
    ],
    keyLink: { href: 'https://build.nvidia.com/', label: 'Get NVIDIA API key' },
    note: 'Free credits on signup. Runs Llama, Mistral, and other open models on NVIDIA hardware.',
    free: true,
  },
  {
    id: 'together',
    label: 'Together AI (free credits)',
    defaultModel: 'meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo',
    defaultBaseUrl: 'https://api.together.xyz/v1',
    models: [
      { id: 'meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo', label: 'Llama 3.2 11B Vision' },
      { id: 'meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo', label: 'Llama 3.1 8B Turbo' },
      { id: 'mistralai/Mistral-7B-Instruct-v0.3', label: 'Mistral 7B v0.3' },
      { id: 'google/gemma-2-9b-it', label: 'Gemma 2 9B' },
    ],
    keyLink: { href: 'https://api.together.ai/settings/api-keys', label: 'Get Together API key' },
    note: '$1 free credit on signup. Fast open-source model inference.',
    free: true,
  },
  {
    id: 'mistral',
    label: 'Mistral AI (free tier)',
    defaultModel: 'mistral-small-latest',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    models: [
      { id: 'mistral-small-latest', label: 'Mistral Small (free tier)' },
      { id: 'open-mistral-7b', label: 'Mistral 7B (open)' },
      { id: 'open-mixtral-8x7b', label: 'Mixtral 8x7B (open)' },
    ],
    keyLink: { href: 'https://console.mistral.ai/api-keys/', label: 'Get Mistral API key' },
    note: 'Rate-limited free tier for Mistral Small and open-weight models.',
    free: true,
  },
  // ── Local ──────────────────────────────────────────────────────────────────
  {
    id: 'ollama',
    label: 'Ollama (local)',
    defaultModel: 'llama3.1',
    models: [
      { id: 'llama3.1', label: 'Llama 3.1' },
      { id: 'llama3.2', label: 'Llama 3.2' },
      { id: 'mistral', label: 'Mistral' },
      { id: 'gemma2', label: 'Gemma 2' },
    ],
    note: 'No API key required when Ollama is running locally on port 11434.',
  },
  {
    id: 'composer',
    label: 'Composer Agent (no API key)',
    defaultModel: 'grok-composer',
    models: [{ id: 'grok-composer', label: 'Grok Composer' }],
    note: 'Uses the built-in agent engine — no external API keys. Ideal for local dev and demos.',
  },
];

function isProviderOption(value: string): value is ProviderOption {
  return PROVIDER_OPTIONS.some((option) => option.id === value);
}

/** Build a lightweight local catalog from a provider's static model list.
 *  This shows immediately when switching providers — no backend round-trip needed. */
function staticCatalogFor(option: (typeof PROVIDER_OPTIONS)[number]): import('@/lib/api').LLMCatalogResponse {
  return {
    provider: option.id,
    key_format: '',
    models: option.models.map((m) => ({ id: m.id, display_name: m.label })),
    recommended_model: option.defaultModel,
    current_model: option.defaultModel,
    current_model_status: null,
    scanned: false,
  };
}

export default function LLMSettingsPanel() {
  const { data, loading, apiError, isDemoData, refetch } = useApiData<LLMSettingsResponse>('/api/settings/llm');

  const [provider, setProvider] = useState<ProviderOption>('gemini');
  const [model, setModel] = useState('gemini-2.5-flash');
  const [catalog, setCatalog] = useState<LLMCatalogResponse | null>(null);
  const [scanning, setScanning] = useState(false);
  const [applyingRecommended, setApplyingRecommended] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');
  const [primaryKey, setPrimaryKey] = useState('');
  const [secondaryKey, setSecondaryKey] = useState('');
  const [clearPrimary, setClearPrimary] = useState(false);
  const [clearSecondary, setClearSecondary] = useState(false);
  const [fallbackProvider, setFallbackProvider] = useState<ProviderOption | ''>('');
  const [fallbackModel, setFallbackModel] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const lastScanRef = useRef<number>(0);
  const SCAN_DEBOUNCE_MS = 8_000;
  const [statusData, setStatusData] = useState<LLMSettingsResponse | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!data) return;
    const savedProvider = isProviderOption(data.provider) ? data.provider : 'gemini';
    setProvider(savedProvider);
    setModel(data.model.replace(/^gemini\//, ''));
    const option = PROVIDER_OPTIONS.find((o) => o.id === savedProvider);
    if (option?.defaultBaseUrl) {
      setBaseUrl(data.base_url || option.defaultBaseUrl);
    } else {
      setBaseUrl('');
    }
    // Populate model dropdown from static list immediately — no backend fetch.
    // Scan models button is the explicit path to live availability data.
    if (option) setCatalog(staticCatalogFor(option));
    const savedFallback = data.fallback_provider;
    if (savedFallback && isProviderOption(savedFallback)) {
      setFallbackProvider(savedFallback);
      setFallbackModel(data.fallback_model ?? '');
    } else {
      setFallbackProvider('');
      setFallbackModel('');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const providerConfig = useMemo(
    () => PROVIDER_OPTIONS.find((option) => option.id === provider) ?? PROVIDER_OPTIONS[0],
    [provider]
  );

  const fallbackProviderConfig = useMemo(
    () =>
      fallbackProvider
        ? PROVIDER_OPTIONS.find((option) => option.id === fallbackProvider) ?? null
        : null,
    [fallbackProvider]
  );

  const fallbackProviderOptions = useMemo(
    () => PROVIDER_OPTIONS.filter((option) => option.id !== provider),
    [provider]
  );

  // The model dropdown is ALWAYS sourced from the selected provider's static list.
  // Backend scan/catalog data is only layered in when it matches the current provider,
  // so a stale Gemini catalog can never leak into Groq/OpenRouter/etc.
  const effectiveCatalog = useMemo<LLMCatalogResponse>(() => {
    const base = staticCatalogFor(providerConfig);
    if (catalog && catalog.provider === provider) {
      // Merge: keep this provider's full static list, overlay availability from the scan.
      const scanById = new Map(catalog.models.map((m) => [m.id, m]));
      const mergedModels = base.models.map((m) => scanById.get(m.id) ?? m);
      // Include any scan-only models not in the static list (e.g. extra OpenRouter free models).
      for (const m of catalog.models) {
        if (!base.models.some((bm) => bm.id === m.id)) mergedModels.push(m);
      }
      return {
        ...catalog,
        models: mergedModels,
        recommended_model: catalog.recommended_model ?? base.recommended_model,
      };
    }
    return base;
  }, [providerConfig, provider, catalog]);

  // Guard: the selected model must always belong to the selected provider.
  // If a stale model lingers (e.g. from a prior scan), snap to the provider default.
  useEffect(() => {
    const valid = effectiveCatalog.models.some((m) => m.id === model);
    if (!valid && effectiveCatalog.models.length > 0) {
      setModel(providerConfig.defaultModel);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider]);

  const display = statusData ?? data;
  const ready = display?.engine_ready ?? false;
  const reachable = display?.reachable;
  const generationOk = display?.generation_ok;
  const showReachableDot = reachable !== undefined;

  // The STATUS box reflects the SAVED/running engine. If the user has switched
  // provider (or edited the model) without saving, that saved status is stale —
  // gate the Gemini error noise behind this so the page stops lying.
  const savedProvider = data?.provider?.replace(/^gemini\//, '');
  const savedModel = data?.model?.replace(/^gemini\//, '');
  const hasUnsavedChanges = Boolean(
    data && (savedProvider !== provider || (savedModel && savedModel !== model && !statusData))
  );
  // The saved API key belongs to the saved provider. Switching providers means
  // the saved key is for a different service and won't work.
  const savedKeyMatchesProvider = savedProvider === provider;

  async function handleApplyRecommended() {
    setApplyingRecommended(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const result = await applyRecommendedLLMModel();
      setCatalog(result.catalog);
      setStatusData(result.status);
      setModel(result.model);
      if (result.applied) {
        setSaveMessage(result.message);
      } else {
        setSaveMessage(result.message);
      }
      await refetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not apply recommended model');
    } finally {
      setApplyingRecommended(false);
    }
  }

  async function handleScanModels() {
    // Scan probes the SAVED config on the backend. If the user changed provider
    // but hasn't saved, scanning the old provider would be misleading.
    const savedProvider = data?.provider?.replace(/^gemini\//, '');
    if (savedProvider && savedProvider !== provider) {
      setSaveError(`Save your provider change to ${providerConfig.label} first, then scan to check model availability.`);
      return;
    }
    const now = Date.now();
    if (now - lastScanRef.current < SCAN_DEBOUNCE_MS) {
      setSaveError(`Scan is rate-limited. Please wait ${Math.ceil((SCAN_DEBOUNCE_MS - (now - lastScanRef.current)) / 1000)}s before scanning again.`);
      return;
    }
    lastScanRef.current = now;
    setScanning(true);
    setSaveError(null);
    try {
      opsLog.record({
        category: 'settings',
        level: 'info',
        action: 'SETTINGS_LLM_SCAN',
        message: 'Scanning LLM model availability',
        detail: { provider },
      });
      const result = await scanLLMModels();
      setCatalog(result);
      opsLog.record({
        category: 'settings',
        level: 'success',
        action: 'SETTINGS_LLM_SCAN_OK',
        message: 'LLM model scan completed',
        detail: {
          provider,
          recommended_model: result.recommended_model,
          current_status: result.current_model_status?.status,
        },
      });
      if (result.recommended_model && result.current_model_status?.status === 'quota_exhausted') {
        setSaveError(
          `Current model has no quota. Switch to ${result.recommended_model} (suggested) and save.`
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Model scan failed';
      setSaveError(message);
      opsLog.record({
        category: 'settings',
        level: 'error',
        action: 'SETTINGS_LLM_SCAN_FAIL',
        message,
        detail: { provider },
      });
    } finally {
      setScanning(false);
    }
  }

  async function handleTestConnection() {
    // Test runs against the SAVED config. Block it when there are unsaved changes
    // so we don't test the old provider and show a misleading error.
    if (hasUnsavedChanges) {
      setSaveError(`Save your changes to ${providerConfig.label} first, then test generation.`);
      return;
    }
    setTesting(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      opsLog.record({
        category: 'settings',
        level: 'info',
        action: 'SETTINGS_LLM_TEST',
        message: 'Testing LLM generation',
        detail: { provider, model },
      });
      const result = await testLLMSettings();
      setStatusData(result);
      if (result.catalog) setCatalog(result.catalog);
      if (result.engine_ready) {
        setSaveMessage('Generation test passed — engine is ready for live simulations.');
        opsLog.record({
          category: 'settings',
          level: 'success',
          action: 'SETTINGS_LLM_TEST_OK',
          message: 'LLM generation test passed',
          detail: { provider, model },
        });
      } else {
        const message = result.generation_error ?? 'Generation test failed. Check API key and quota.';
        setSaveError(message);
        opsLog.record({
          category: 'settings',
          level: 'error',
          action: 'SETTINGS_LLM_TEST_FAIL',
          message,
          detail: { provider, model },
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Connection test failed';
      setSaveError(message);
      opsLog.record({
        category: 'settings',
        level: 'error',
        action: 'SETTINGS_LLM_TEST_FAIL',
        message,
        detail: { provider, model },
      });
    } finally {
      setTesting(false);
    }
  }
  const hideAuthBanner = apiError?.code === 'AUTH_REQUIRED';
  const needsKey = provider !== 'ollama' && provider !== 'composer';

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);

    try {
      opsLog.record({
        category: 'settings',
        level: 'info',
        action: 'SETTINGS_LLM_SAVE',
        message: 'Saving simulation engine settings',
        detail: { provider, model: model.trim() },
      });
      const updated = await updateLLMSettings({
        provider,
        model: model.trim(),
        base_url: providerConfig.defaultBaseUrl ? baseUrl.trim() || null : null,
        ...(primaryKey.trim() ? { api_key_primary: primaryKey.trim() } : {}),
        ...(secondaryKey.trim() ? { api_key_secondary: secondaryKey.trim() } : {}),
        ...(clearPrimary ? { clear_primary: true } : {}),
        ...(clearSecondary ? { clear_secondary: true } : {}),
        ...(fallbackProvider
          ? {
              fallback_provider: fallbackProvider,
              fallback_model: fallbackModel.trim() || null,
            }
          : {}),
        ...(!fallbackProvider && data?.fallback_provider ? { clear_fallback: true } : {}),
      });
      setPrimaryKey('');
      setSecondaryKey('');
      setClearPrimary(false);
      setClearSecondary(false);
      setSaveMessage('Settings saved. Simulations will use these keys immediately.');
      opsLog.record({
        category: 'settings',
        level: 'success',
        action: 'SETTINGS_LLM_SAVE_OK',
        message: 'Simulation engine settings saved',
        detail: { provider: updated.provider, model: updated.model },
      });
      await refetch();
      if (updated.provider && isProviderOption(updated.provider)) {
        setProvider(updated.provider);
      }
      if (updated.model) setModel(updated.model);
      if (updated.fallback_provider && isProviderOption(updated.fallback_provider)) {
        setFallbackProvider(updated.fallback_provider);
        setFallbackModel(updated.fallback_model ?? '');
      } else {
        setFallbackProvider('');
        setFallbackModel('');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save settings';
      setSaveError(message);
      opsLog.record({
        category: 'settings',
        level: 'error',
        action: 'SETTINGS_LLM_SAVE_FAIL',
        message,
        detail: { provider, model: model.trim() },
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {!hideAuthBanner && <ApiErrorBanner error={apiError} />}

      {loading && (
        <div className="font-mono text-[11px] text-accent-sunset animate-pulse">CHECKING ENGINE STATUS…</div>
      )}

      {!loading && (
        <div className="space-y-6">
          <div
            className={`hud-panel p-6 rounded-sm border ${
              hasUnsavedChanges ? 'border-accent-twilight/50 bg-accent-twilight/5' : ready ? 'border-accent-breeze/50 bg-accent-breeze/5' : 'border-hairline bg-canvas-soft/40'
            }`}
          >
            <div className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset mb-2">STATUS</div>

            {hasUnsavedChanges ? (
              <div className="space-y-2">
                <div className="text-2xl font-normal text-ink">UNSAVED CHANGES</div>
                <p className="text-sm text-ink/70">
                  You selected <span className="text-accent-twilight">{providerConfig.label}</span> ·{' '}
                  <span className="text-accent-twilight">{model}</span>.{' '}
                  Click <span className="text-ink">Save settings</span> to apply
                  {needsKey && !savedKeyMatchesProvider ? ' — and add a key for this provider below.' : ' and test it.'}
                </p>
                <p className="text-xs text-body-mid font-mono">
                  Currently running: {display?.provider} · {display?.model}
                </p>
              </div>
            ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-2xl font-normal text-ink">
                {ready ? 'ENGINE READY' : needsKey ? 'ENGINE NOT READY' : 'CONFIGURE PROVIDER'}
              </div>
              {showReachableDot && (
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas-soft/30 px-3 py-1 text-[11px] font-mono tracking-caption-mono-sm text-ink/70"
                  title={display?.reachable_error ?? (reachable ? 'API key accepted' : 'Provider unreachable')}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${reachable ? 'bg-accent-breeze' : 'bg-accent-sunset'}`}
                    aria-hidden
                  />
                  {reachable ? 'PROVIDER REACHABLE' : 'PROVIDER UNREACHABLE'}
                </span>
              )}
              {generationOk !== undefined && generationOk !== null && (
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas-soft/30 px-3 py-1 text-[11px] font-mono tracking-caption-mono-sm text-ink/70"
                  title={display?.generation_error ?? (generationOk ? 'Can generate responses' : 'Cannot generate')}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${generationOk ? 'bg-accent-breeze' : 'bg-accent-sunset'}`}
                    aria-hidden
                  />
                  {generationOk ? 'GENERATION OK' : 'GENERATION FAILED'}
                </span>
              )}
              {generationOk === null && (
                <span className="inline-flex items-center gap-2 rounded-full border border-hairline bg-canvas-soft/30 px-3 py-1 text-[11px] font-mono tracking-caption-mono-sm text-body-mid">
                  Run test generation to verify quota
                </span>
              )}
            </div>
            )}
            {!hasUnsavedChanges && display && (
              <p className="mt-2 text-sm text-ink/60">
                Provider: <span className="text-accent-sunset-soft">{display.provider}</span> · Model:{' '}
                <span className="text-accent-sunset-soft">{display.model}</span>
                {display.config_source && (
                  <>
                    {' '}
                    · Source: <span className="text-accent-sunset-soft">{display.config_source}</span>
                  </>
                )}
              </p>
            )}
            {!hasUnsavedChanges && display?.generation_error && (
              <p className="mt-2 text-xs font-mono text-accent-sunset/90">{display.generation_error}</p>
            )}
            {!hasUnsavedChanges && showReachableDot && !reachable && display?.reachable_error && !display?.generation_error && (
              <p className="mt-2 text-xs font-mono text-accent-sunset/90">{display.reachable_error}</p>
            )}
          </div>

          {!hasUnsavedChanges && display?.degraded ? (
            <LLMDegradationBanner
              degradation={{
                degraded: true,
                active_provider: display.active_provider,
                configured_provider: display.provider,
                message: display.message,
              }}
            />
          ) : null}

          {/* Auto-prompt: reachable but generation failing — suggest scan (only for the SAVED provider) */}
          {!hasUnsavedChanges && !scanning && !catalog?.scanned && reachable === true && generationOk === false && (
            <div className="rounded-sm border border-accent-sunset/30 bg-accent-sunset/5 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-ink">
                  Provider reachable but generation is failing — likely a quota or model issue.
                </p>
                <p className="text-xs text-body-mid mt-0.5">
                  Scan available models to find one with quota.
                </p>
              </div>
              <Button type="button" variant="outline-sm" onClick={() => void handleScanModels()} disabled={scanning}>
                Scan models
              </Button>
            </div>
          )}

          <form onSubmit={handleSave} className="hud-panel p-6 rounded-sm space-y-5">
            <div>
              <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-accent-sunset uppercase">
                Provider settings
              </h2>
              <p className="mt-2 text-sm text-body/80">
                Configure API keys here. Changes apply immediately — no restart or environment edits required.
              </p>
            </div>

            <label className="block space-y-2">
              <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">Provider</span>
              <select
                value={provider}
                onChange={(event) => {
                  const next = event.target.value as ProviderOption;
                  setProvider(next);
                  // Clear stale status/errors from the previous provider.
                  setSaveError(null);
                  setSaveMessage(null);
                  setStatusData(null);
                  const option = PROVIDER_OPTIONS.find((item) => item.id === next);
                  if (option) {
                    setModel(option.defaultModel);
                    setBaseUrl(option.defaultBaseUrl ?? '');
                    // Immediately swap the model list — no backend call needed.
                    setCatalog(staticCatalogFor(option));
                  }
                }}
                className="w-full rounded border border-hairline bg-canvas-soft/50 px-3 py-2 font-mono text-xs text-ink focus:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
              >
                {PROVIDER_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.free ? `★ ${option.label}` : option.label}
                  </option>
                ))}
              </select>
            </label>

            <LLMModelPicker
              catalog={effectiveCatalog}
              model={model}
              onModelChange={setModel}
              onScan={() => void handleScanModels()}
              onApplyRecommended={() => void handleApplyRecommended()}
              scanning={scanning}
              applyingRecommended={applyingRecommended}
            />

            {(provider === 'ollama' || providerConfig.defaultBaseUrl) && (
              <Input
                label={provider === 'ollama' ? 'Ollama base URL (optional)' : 'API base URL'}
                value={baseUrl}
                onChange={(event) => setBaseUrl(event.target.value)}
                placeholder={providerConfig.defaultBaseUrl ?? 'http://localhost:11434'}
                className="font-mono text-xs"
              />
            )}

            {needsKey && (
              <div className="space-y-4 pt-2 border-t border-hairline">
                {!savedKeyMatchesProvider && data?.api_key_primary_set && (
                  <p className="text-xs font-mono text-accent-twilight">
                    The saved key is for {savedProvider}. Paste a {providerConfig.label} key below — it won't work otherwise.
                  </p>
                )}
                <div className="space-y-2">
                  <Input
                    label="Primary API key"
                    type="password"
                    value={primaryKey}
                    onChange={(event) => setPrimaryKey(event.target.value)}
                    placeholder={
                      savedKeyMatchesProvider && data?.api_key_primary_masked
                        ? `Saved: ${data.api_key_primary_masked}`
                        : `Paste ${providerConfig.label} API key`
                    }
                    autoComplete="off"
                    className="font-mono text-xs"
                  />
                  {savedKeyMatchesProvider && data?.api_key_primary_set && (
                    <label className="flex items-center gap-2 text-xs text-body-mid">
                      <input
                        type="checkbox"
                        checked={clearPrimary}
                        onChange={(event) => setClearPrimary(event.target.checked)}
                        className="rounded border-hairline"
                      />
                      Remove saved primary key
                    </label>
                  )}
                </div>

                <div className="space-y-2">
                  <Input
                    label="Secondary API key (failover)"
                    type="password"
                    value={secondaryKey}
                    onChange={(event) => setSecondaryKey(event.target.value)}
                    placeholder={
                      data?.api_key_secondary_masked
                        ? `Saved: ${data.api_key_secondary_masked}`
                        : 'Optional backup when primary quota is full'
                    }
                    autoComplete="off"
                    className="font-mono text-xs"
                  />
                  {data?.api_key_secondary_set && (
                    <label className="flex items-center gap-2 text-xs text-body-mid">
                      <input
                        type="checkbox"
                        checked={clearSecondary}
                        onChange={(event) => setClearSecondary(event.target.checked)}
                        className="rounded border-hairline"
                      />
                      Remove saved secondary key
                    </label>
                  )}
                  <p className="text-xs text-body-mid">
                    When the primary key hits rate limits or quota, simulations automatically retry with the secondary key.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4 pt-2 border-t border-hairline">
              <div>
                <h3 className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">
                  Provider failover
                </h3>
                <p className="mt-2 text-sm text-body/80">
                  When the primary provider is unreachable or rate-limited, simulations can retry with an
                  alternate provider. You will see a non-blocking banner in-game when failover is active.
                </p>
              </div>

              <label className="block space-y-2">
                <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">
                  Fallback provider
                </span>
                <select
                  value={fallbackProvider}
                  onChange={(event) => {
                    const next = event.target.value;
                    if (!next) {
                      setFallbackProvider('');
                      setFallbackModel('');
                      return;
                    }
                    if (!isProviderOption(next)) return;
                    setFallbackProvider(next);
                    const option = PROVIDER_OPTIONS.find((item) => item.id === next);
                    if (option) setFallbackModel(option.defaultModel);
                  }}
                  className="w-full rounded border border-hairline bg-canvas-soft/50 px-3 py-2 font-mono text-xs text-ink focus:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
                >
                  <option value="">None</option>
                  {fallbackProviderOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.free ? `★ ${option.label}` : option.label}
                    </option>
                  ))}
                </select>
              </label>

              {fallbackProvider && fallbackProviderConfig ? (
                <label className="block space-y-2">
                  <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">
                    Fallback model
                  </span>
                  <select
                    value={fallbackModel}
                    onChange={(event) => setFallbackModel(event.target.value)}
                    className="w-full rounded border border-hairline bg-canvas-soft/50 px-3 py-2 font-mono text-xs text-ink focus:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
                  >
                    {fallbackProviderConfig.models.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {entry.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-body-mid">
                    Default for {fallbackProviderConfig.label}: {fallbackProviderConfig.defaultModel}
                  </p>
                </label>
              ) : null}
            </div>

            {providerConfig.note && <p className="text-sm text-body/80">{providerConfig.note}</p>}

            {saveMessage && (
              <p className="text-sm text-accent-breeze font-mono">{saveMessage}</p>
            )}
            {saveError && (
              <p className="text-sm text-hostile font-mono">{saveError}</p>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save settings'}
              </Button>
              <Button type="button" variant="outline" onClick={() => void handleTestConnection()} disabled={testing || loading}>
                {testing ? 'Testing generation…' : 'Test generation'}
              </Button>
              <Link
                href="/war-room"
                className="px-4 py-2 rounded-full border border-white/25 text-accent-sunset text-xs font-mono tracking-caption-mono-sm hover:bg-canvas-soft inline-flex items-center"
              >
                Open war room
              </Link>
              {providerConfig.keyLink && (
                <a
                  href={providerConfig.keyLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-full border border-accent-twilight/40 text-accent-twilight text-xs font-mono tracking-caption-mono-sm hover:bg-accent-twilight/10 inline-flex items-center"
                >
                  {providerConfig.keyLink.label}
                </a>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}