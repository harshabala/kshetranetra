"use client";

import { useEffect, useState } from "react";
import { getLLMSettings } from "@/lib/api";
import { useToasts } from "@/hooks/useToasts";
import { useThemeContext } from "@/components/ThemeProvider";
import Link from "next/link";

export default function SettingsPage() {
  const [settings, setSettings] = useState<{ provider: string; model: string; api_key_set: boolean } | null>(null);
  const { success } = useToasts();
  const { theme, setTheme } = useThemeContext();

  useEffect(() => {
    getLLMSettings().then(setSettings);
  }, []);

  return (
    <div className="min-h-screen bg-[var(--kn-bg)] p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="text-[var(--kn-info)] font-mono text-xs hover:underline">&larr; BACK TO GLOBE</Link>
        <h1 className="text-[var(--kn-text)] text-xl font-bold mt-4 mb-6">Settings</h1>

        <div className="bg-[var(--kn-card)] border border-[var(--kn-border)] rounded-lg p-6">
          <h2 className="text-[var(--kn-info)] font-mono text-xs tracking-wider mb-4">APPEARANCE</h2>
          <p className="text-sm text-[var(--kn-muted)] mb-4">
            Switch between the dark HUD interface and a clean light theme.
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setTheme("dark")}
              className={`font-mono text-xs tracking-wider px-4 py-2 rounded border transition ${
                theme === "dark"
                  ? "border-[var(--kn-info)] bg-[var(--kn-info)]/10 text-[var(--kn-info)]"
                  : "border-[var(--kn-border)] text-[var(--kn-muted)] hover:border-[var(--kn-info)]/40"
              }`}
            >
              DARK
            </button>
            <button
              onClick={() => setTheme("light")}
              className={`font-mono text-xs tracking-wider px-4 py-2 rounded border transition ${
                theme === "light"
                  ? "border-[var(--kn-info)] bg-[var(--kn-info)]/10 text-[var(--kn-info)]"
                  : "border-[var(--kn-border)] text-[var(--kn-muted)] hover:border-[var(--kn-info)]/40"
              }`}
            >
              LIGHT
            </button>
          </div>
        </div>

        <div className="bg-[var(--kn-card)] border border-[var(--kn-border)] rounded-lg p-6 mt-6">
          <h2 className="text-[var(--kn-info)] font-mono text-xs tracking-wider mb-4">LLM PROVIDER</h2>
          {settings ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--kn-muted)]">Provider</span>
                <span className="text-[var(--kn-text)] font-mono">{settings.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--kn-muted)]">Model</span>
                <span className="text-[var(--kn-text)] font-mono">{settings.model}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--kn-muted)]">API Key</span>
                <span className={`font-mono ${settings.api_key_set ? "text-[var(--kn-friendly)]" : "text-[var(--kn-warning)]"}`}>
                  {settings.api_key_set ? "\u25CF SET" : "\u25CF NOT SET"}
                </span>
              </div>
              <p className="text-[var(--kn-muted)] text-xs mt-4">
                Configure via environment variables: LLM_PROVIDER, LLM_MODEL, LLM_API_KEY
              </p>
            </div>
          ) : (
            <p className="text-[var(--kn-muted)] font-mono text-xs animate-pulse">Loading...</p>
          )}
        </div>

        <div className="bg-[var(--kn-card)] border border-[var(--kn-border)] rounded-lg p-6 mt-6">
          <h2 className="text-[var(--kn-info)] font-mono text-xs tracking-wider mb-4">ONBOARDING</h2>
          <p className="text-sm text-[var(--kn-muted)] mb-4">
            Replay the first-run guided briefing on the home screen.
          </p>
          <button
            onClick={() => {
              try {
                localStorage.removeItem("kn_onboarding_complete");
              } catch {
                // ignore
              }
              success({ title: "Onboarding reset — visit home to replay" });
            }}
            className="font-mono text-xs tracking-wider px-4 py-2 rounded border border-[var(--kn-info)]/30 bg-[var(--kn-info)]/10 text-[var(--kn-info)] hover:bg-[var(--kn-info)]/20 transition"
          >
            RESET ONBOARDING
          </button>
        </div>
      </div>
    </div>
  );
}
