"use client";

import { useEffect, useState } from "react";
import { getLLMSettings } from "@/lib/api";
import Link from "next/link";

export default function SettingsPage() {
  const [settings, setSettings] = useState<{ provider: string; model: string; api_key_set: boolean } | null>(null);

  useEffect(() => {
    getLLMSettings().then(setSettings);
  }, []);

  return (
    <div className="min-h-screen bg-kn-bg p-8">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="text-kn-info font-mono text-xs hover:underline">&larr; BACK TO GLOBE</Link>
        <h1 className="text-white text-xl font-bold mt-4 mb-6">Settings</h1>

        <div className="bg-kn-card border border-gray-800 rounded-lg p-6">
          <h2 className="text-kn-info font-mono text-xs tracking-wider mb-4">LLM PROVIDER</h2>
          {settings ? (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Provider</span>
                <span className="text-white font-mono">{settings.provider}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Model</span>
                <span className="text-white font-mono">{settings.model}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">API Key</span>
                <span className={`font-mono ${settings.api_key_set ? "text-kn-friendly" : "text-kn-warning"}`}>
                  {settings.api_key_set ? "\u25CF SET" : "\u25CF NOT SET"}
                </span>
              </div>
              <p className="text-gray-600 text-xs mt-4">
                Configure via environment variables: LLM_PROVIDER, LLM_MODEL, LLM_API_KEY
              </p>
            </div>
          ) : (
            <p className="text-gray-500 font-mono text-xs animate-pulse">Loading...</p>
          )}
        </div>
      </div>
    </div>
  );
}
