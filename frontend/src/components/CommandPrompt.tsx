"use client";

import { useState } from "react";

interface CommandPromptProps {
  onSubmit: (prompt: string) => void;
  isLoading?: boolean;
}

export default function CommandPrompt({ onSubmit, isLoading }: CommandPromptProps) {
  const [prompt, setPrompt] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && !isLoading) {
      onSubmit(prompt.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-3xl mx-auto">
      <div className="flex items-center gap-3 bg-kn-bg/80 border border-kn-info/20 rounded-lg px-5 py-3.5 backdrop-blur-sm">
        <span className="text-kn-info font-mono text-sm">▶</span>
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe a geopolitical scenario to simulate..."
          className="flex-1 bg-transparent text-gray-200 placeholder-gray-600 outline-none text-sm"
          disabled={isLoading}
        />
        <kbd className="text-gray-600 font-mono text-xs border border-gray-800 px-2 py-0.5 rounded">
          ⏎ Enter
        </kbd>
      </div>
    </form>
  );
}
