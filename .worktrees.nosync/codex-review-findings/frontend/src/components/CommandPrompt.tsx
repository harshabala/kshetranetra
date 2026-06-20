"use client";

import { useState, type FormEvent } from "react";

interface CommandPromptProps {
  onSubmit: (prompt: string) => void;
  isLoading?: boolean;
}

const samplePrompts = [
  "Galwan Valley escalation. China mobilizes Western Theater Command.",
  "South China Sea blockade scenario with US carrier intervention.",
  "Baltic crisis after cyberattacks disable regional air defense nodes.",
];

export default function CommandPrompt({ onSubmit, isLoading }: CommandPromptProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (prompt.trim() && !isLoading) {
      onSubmit(prompt.trim());
    }
  };

  return (
    <div className="hud-panel scanlines rounded-[28px] px-5 py-5 md:px-7 md:py-6">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="hud-kicker text-kn-info/80">Scenario Ingress</p>
          <p className="mt-2 text-sm text-gray-400">
            Describe the trigger, actors, and theater. The engine will parse, enrich, and brief automatically.
          </p>
        </div>
        <div className="hidden rounded-full border border-kn-friendly/20 bg-kn-friendly/10 px-3 py-1 text-[10px] font-mono tracking-[0.28em] text-kn-friendly md:block">
          LIVE ANALYSIS
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="relative overflow-hidden rounded-[22px] border border-kn-info/20 bg-white/[0.03]">
          <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-kn-info/10 to-transparent" />
          <div className="relative flex items-start gap-4 px-5 py-4">
            <span className="mt-1 text-kn-info font-mono text-lg">▶</span>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe a geopolitical scenario to simulate..."
              className="min-h-[92px] flex-1 resize-none bg-transparent text-sm leading-7 text-gray-100 placeholder:text-gray-600 outline-none"
              disabled={isLoading}
            />
            <div className="hidden flex-col items-end gap-3 lg:flex">
              <kbd className="rounded border border-gray-800 bg-black/30 px-2 py-1 font-mono text-[10px] text-gray-500">
                ENTER
              </kbd>
              <button
                type="submit"
                disabled={isLoading || !prompt.trim()}
                className="rounded-full border border-kn-friendly/40 bg-kn-friendly/10 px-5 py-2 text-[11px] font-mono tracking-[0.22em] text-kn-friendly transition hover:bg-kn-friendly/20 disabled:border-gray-800 disabled:bg-transparent disabled:text-gray-700"
              >
                EXECUTE
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="mt-5 flex flex-wrap gap-2">
        {samplePrompts.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setPrompt(example)}
            className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-mono tracking-[0.15em] text-gray-400 transition hover:border-kn-info/30 hover:text-kn-info"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
