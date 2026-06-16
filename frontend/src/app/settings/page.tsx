"use client";

import Link from "next/link";
import PageWrapper from "@/components/PageWrapper";
import AccountEmailSection from "@/components/AccountEmailSection";
import YourDataSection from "@/components/YourDataSection";
import { useApiData } from "@/hooks/useApiData";

interface LLMSettings {
  provider: string;
  model: string;
  api_key_set: boolean;
}

export default function SettingsPage() {
  const { data: llmSettings, loading, error, apiError, isDemoData } = useApiData<LLMSettings>('/api/settings/llm', null as any);
  return (
    <PageWrapper title="SYSTEM SETTINGS" subtitle="Global configuration — LLM provider and interface control" isDemoData={isDemoData} error={apiError}>
      <div className="space-y-8 pb-20">
        <AccountEmailSection />
        <YourDataSection />

        <div className="kn-card p-6">
          <h2 className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink mb-4">
            OPERATIONS LOG
          </h2>
          <p className="text-body-sm text-body-mid mb-4">
            SITREP trace of your actions, API calls, wargame orders, and errors — copy and share when debugging.
          </p>
          <Link
            href="/settings/operations-log"
            className="inline-flex items-center rounded-pill border border-accent-breeze/40 px-4 py-2 font-mono text-body-sm text-accent-breeze transition hover:bg-accent-breeze/10"
          >
            Open Operations Log
          </Link>
        </div>

        <div className="kn-card p-6">
          <h2 className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink mb-4">
            APPEARANCE
          </h2>
          <p className="text-body-sm text-body-mid mb-4">
            Dark canvas interface — per brand design system.
          </p>
          <div className="inline-flex items-center rounded-pill border border-white/25 px-4 py-2 text-body-sm text-ink">
            Dark mode (fixed)
          </div>
        </div>

        <div className="kn-card p-6">
          <h2 className="font-mono text-caption-mono uppercase tracking-caption-mono text-ink mb-4">
            SIMULATION ENGINE
          </h2>
          <p className="text-body-sm text-body-mid mb-4">
            Configure the LLM game master, per-turn image art, and cinematic recap video providers.
          </p>

          {loading && <div className="text-body-mid animate-pulse font-mono text-body-sm">Querying config registry…</div>}
          {error && <div className="text-hostile font-mono text-body-sm">Config access denied: {error}</div>}

          {llmSettings && (
            <div className="space-y-4 text-body-sm mb-4">
              <div className="flex justify-between border-b border-hairline pb-2">
                <span className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">LLM provider</span>
                <span className="text-ink">{llmSettings.provider}</span>
              </div>
              <div className="flex justify-between border-b border-hairline pb-2">
                <span className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">Model</span>
                <span className="text-ink">{llmSettings.model}</span>
              </div>
              <div className="flex justify-between border-b border-hairline pb-2">
                <span className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">API key</span>
                <span className={llmSettings.api_key_set ? "text-accent-breeze" : "text-accent-sunset"}>
                  {llmSettings.api_key_set ? "Configured" : "Required"}
                </span>
              </div>
            </div>
          )}

          <Link
            href="/settings/simulation"
            className="inline-flex items-center rounded-pill border border-accent-sunset/40 px-4 py-2 font-mono text-body-sm text-accent-sunset transition hover:bg-accent-sunset/10"
          >
            Open Simulation Engine
          </Link>
        </div>
      </div>
    </PageWrapper>
  );
}