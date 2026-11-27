"use client";

import { useState, type FormEvent } from "react";
import { Button, Card, CardContent, CardDescription, CardHeader, Eyebrow } from "@/components/ui";
import { knClasses } from "@/lib/design-tokens";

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
    <Card padding="lg">
      <CardHeader className="border-b border-hairline pb-4 mb-0">
        <div className="flex items-center justify-between gap-4">
          <div>
            <Eyebrow className="text-accent-twilight">Scenario ingress</Eyebrow>
            <CardDescription className="mt-2 text-body">
              Describe the trigger, actors, and theater. The engine will parse, enrich, and brief automatically.
            </CardDescription>
          </div>
          <div className="hidden rounded-pill border border-hairline bg-canvas-soft px-3 py-1 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-accent-breeze md:block">
            Live analysis
          </div>
        </div>
      </CardHeader>

      <CardContent className="mt-5">
        <form onSubmit={handleSubmit}>
          <div className="rounded-sm border border-hairline bg-canvas-soft">
            <div className="flex items-start gap-4 px-5 py-4">
              <span className="mt-1 font-mono text-body-lg text-accent-twilight">▶</span>
              <textarea
                aria-label="Describe a geopolitical scenario to simulate"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe a geopolitical scenario to simulate..."
                className={`${knClasses.input} min-h-[92px] flex-1 resize-none border-0 bg-transparent px-0 py-0 focus:border-0`}
                disabled={isLoading}
              />
              <div className="hidden flex-col items-end gap-3 lg:flex">
                <kbd className="rounded-sm border border-hairline bg-canvas-soft px-2 py-1 font-mono text-caption-mono-sm text-body-mid">
                  Enter
                </kbd>
                <Button type="submit" variant="primary" disabled={isLoading || !prompt.trim()}>
                  Execute
                </Button>
              </div>
            </div>
          </div>
        </form>

        <div className="mt-5 flex flex-wrap gap-2">
          {samplePrompts.map((example) => (
            <Button
              key={example}
              type="button"
              variant="outline-sm"
              onClick={() => setPrompt(example)}
            >
              {example}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}