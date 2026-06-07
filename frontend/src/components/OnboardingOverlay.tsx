"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, Eyebrow, SectionHeader } from "@/components/ui";

const STORAGE_KEY = "kn_onboarding_complete";
const TOTAL_STEPS = 4;

export default function OnboardingOverlay() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [transitioning, setTransitioning] = useState(false);

  useEffect(() => {
    try {
      const done = localStorage.getItem(STORAGE_KEY);
      if (!done || done !== "true") {
        setVisible(true);
      }
    } catch {
      // localStorage unavailable
    }
  }, []);

  const complete = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // ignore
    }
    setVisible(false);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      if (next >= TOTAL_STEPS) {
        complete();
        return;
      }
      setTransitioning(true);
      setTimeout(() => {
        setStep(next);
        setTransitioning(false);
      }, 280);
    },
    [complete],
  );

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-canvas/95 backdrop-blur-sm" />

      <Button
        type="button"
        variant="outline-sm"
        onClick={complete}
        className="absolute right-6 top-6 z-10 text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid"
      >
        Skip briefing
      </Button>

      <div
        className={`relative z-10 w-[min(92vw,38rem)] transition-all duration-280 ${transitioning ? "scale-[0.97] opacity-0" : "scale-100 opacity-100"}`}
      >
        {step === 0 && <StepWelcome onNext={() => goTo(1)} />}
        {step === 1 && <StepMission onNext={() => goTo(2)} />}
        {step === 2 && <StepTactical onNext={() => goTo(3)} />}
        {step === 3 && <StepPowerUser onLaunch={complete} />}

        <div className="mt-8 flex items-center justify-center gap-2">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              className={`h-1.5 transition-all duration-300 ${i === step ? "w-6 bg-accent-breeze" : i < step ? "w-1.5 bg-accent-breeze/40" : "w-1.5 bg-canvas-mid"}`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
          <Eyebrow className="ml-3 text-caption-mono-sm text-body-mid">
            {step + 1}/{TOTAL_STEPS}
          </Eyebrow>
        </div>
      </div>
    </div>
  );
}

function StepWelcome({ onNext }: { onNext: () => void }) {
  return (
    <Card padding="xl" className="text-center">
      <SectionHeader
        eyebrow="Incoming transmission"
        title="Welcome, operator"
        titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink"
        eyebrowClassName="mb-3 text-accent-sunset"
      />

      <Eyebrow className="mt-4 text-caption-mono-sm text-accent-twilight">
        KshetraNetra v1.0 — Strategic simulation command
      </Eyebrow>

      <div className="mx-auto mt-8 max-w-md space-y-4 text-body-sm leading-7 text-body">
        <p>
          KshetraNetra is an <span className="text-accent-breeze">AI-powered geopolitical simulation platform</span>.
        </p>
        <p>
          Design war scenarios, watch them unfold in real-time, and analyze outcomes with branching timeline analysis.
        </p>
      </div>

      <Button type="button" onClick={onNext} className="mt-10">
        Proceed
      </Button>
    </Card>
  );
}

function StepMission({ onNext }: { onNext: () => void }) {
  return (
    <Card padding="xl" className="text-center">
      <SectionHeader
        eyebrow="Step 2 — Mission briefing"
        title="Command interface"
        titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink"
        eyebrowClassName="mb-3 text-accent-twilight"
      />

      <Card padding="lg" className="mx-auto mt-8 border-accent-twilight/20 bg-canvas-soft text-left">
        <div className="flex items-center gap-2">
          <span className="text-accent-twilight">▶</span>
          <Eyebrow className="text-caption-mono-sm text-body">Command prompt</Eyebrow>
        </div>
        <p className="mt-3 text-body-sm leading-7 text-body">
          Enter a natural language scenario — describe the conflict, countries, and conditions.
        </p>
        <div className="mt-4 rounded-sm border border-dashed border-hairline bg-canvas px-4 py-3">
          <p className="font-mono text-body-sm italic text-accent-breeze/80">
            &quot;India-China border escalation in Ladakh with Pakistan joining as third front&quot;
          </p>
        </div>
      </Card>

      <p className="mt-5 text-body-sm text-body-mid">
        Or use a <span className="text-accent-sunset">preset scenario</span> from the cards below the prompt.
      </p>

      <Button type="button" onClick={onNext} className="mt-8">
        Next
      </Button>
    </Card>
  );
}

function StepTactical({ onNext }: { onNext: () => void }) {
  const items = [
    { icon: "~", label: "AI enrichment", desc: "AI enriches your scenario with real-world data" },
    { icon: "///", label: "Tactical map", desc: "Watch the simulation unfold on an interactive map" },
    { icon: "?", label: "Live intel", desc: "Chat with the AI to ask questions mid-simulation" },
    { icon: "+", label: "Fork & branch", desc: "Clone scenarios to explore alternate outcomes" },
  ];

  return (
    <Card padding="xl" className="text-center">
      <SectionHeader
        eyebrow="Step 3 — Tactical overview"
        title="What to expect"
        titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink"
        eyebrowClassName="mb-3 text-accent-twilight"
      />

      <div className="mx-auto mt-8 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <Card key={item.label} padding="md" className="text-left">
            <p className="font-mono text-body-lg text-accent-twilight">{item.icon}</p>
            <Eyebrow className="mt-2 text-caption-mono-sm text-accent-sunset">{item.label}</Eyebrow>
            <p className="mt-2 text-body-sm leading-6 text-body">{item.desc}</p>
          </Card>
        ))}
      </div>

      <Button type="button" onClick={onNext} className="mt-8">
        Next
      </Button>
    </Card>
  );
}

function StepPowerUser({ onLaunch }: { onLaunch: () => void }) {
  const tips = [
    { key: "⌘K", text: "Open the command palette" },
    { key: "Clone", text: "Clone scenarios to explore variations" },
    { key: "Share", text: "Share briefings with your team" },
    { key: "PDF", text: "Export PDF reports of outcomes" },
  ];

  return (
    <Card padding="xl" className="text-center">
      <SectionHeader
        eyebrow="Step 4 — Power user tips"
        title="Advanced ops"
        titleClassName="font-sans text-display-sm font-normal tracking-display-sm text-ink"
        eyebrowClassName="mb-3 text-accent-twilight"
      />

      <div className="mx-auto mt-8 max-w-sm space-y-3">
        {tips.map((tip) => (
          <Card key={tip.key} padding="md" className="flex items-center gap-4 text-left">
            <span className="inline-block min-w-[3.5rem] rounded-pill border border-accent-twilight/30 bg-accent-twilight/10 px-2 py-1 text-center font-mono text-body-sm text-accent-twilight">
              {tip.key}
            </span>
            <span className="text-body-sm text-body">{tip.text}</span>
          </Card>
        ))}
      </div>

      <Button type="button" variant="primary" onClick={onLaunch} className="mt-10">
        Launch
      </Button>

      <Eyebrow className="mt-4 text-caption-mono-sm text-body-mid">
        You can replay this briefing from settings
      </Eyebrow>
    </Card>
  );
}