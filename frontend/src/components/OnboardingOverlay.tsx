"use client";

import { useCallback, useEffect, useState } from "react";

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
      {/* backdrop */}
      <div className="absolute inset-0 bg-[#04060d]/95 backdrop-blur-sm" />

      {/* CRT scanline overlay */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 4px)",
        }}
      />

      {/* scan sweep line */}
      <div className="pointer-events-none absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-kn-info/40 to-transparent animate-onboarding-sweep" />

      {/* skip button */}
      <button
        onClick={complete}
        className="absolute right-6 top-6 z-10 font-mono text-[10px] tracking-[0.3em] text-gray-500 transition hover:text-kn-info"
      >
        SKIP BRIEFING
      </button>

      {/* content area */}
      <div
        className={`relative z-10 w-[min(92vw,38rem)] transition-all duration-280 ${
          transitioning ? "scale-[0.97] opacity-0" : "scale-100 opacity-100"
        }`}
      >
        {step === 0 && <StepWelcome onNext={() => goTo(1)} />}
        {step === 1 && <StepMission onNext={() => goTo(2)} />}
        {step === 2 && <StepTactical onNext={() => goTo(3)} />}
        {step === 3 && <StepPowerUser onLaunch={complete} />}

        {/* step dots */}
        <div className="mt-8 flex items-center justify-center gap-2">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === step
                  ? "w-6 bg-kn-info"
                  : i < step
                    ? "w-1.5 bg-kn-info/40"
                    : "w-1.5 bg-gray-700"
              }`}
              aria-label={`Go to step ${i + 1}`}
            />
          ))}
          <span className="ml-3 font-mono text-[10px] tracking-[0.2em] text-gray-600">
            {step + 1}/{TOTAL_STEPS}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Step components ---------- */

function StepWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div className="text-center">
      <p className="hud-kicker text-kn-warning animate-pulse">INCOMING TRANSMISSION</p>

      <h2 className="mt-6 text-3xl font-bold tracking-[0.18em] text-white md:text-4xl onboarding-glitch">
        WELCOME, OPERATOR
      </h2>

      <div className="mx-auto mt-2 h-px w-48 bg-gradient-to-r from-transparent via-kn-info/60 to-transparent" />

      <p className="mt-6 font-mono text-[11px] tracking-[0.24em] text-kn-info">
        KSHETRANETRA v1.0 — STRATEGIC SIMULATION COMMAND
      </p>

      <div className="mx-auto mt-8 max-w-md space-y-4 text-sm leading-7 text-gray-400">
        <p>
          KshetraNetra is an <span className="text-kn-friendly">AI-powered geopolitical simulation platform</span>.
        </p>
        <p>
          Design war scenarios, watch them unfold in real-time, and analyze outcomes with branching timeline analysis.
        </p>
      </div>

      <button onClick={onNext} className="onboarding-btn mt-10">
        PROCEED
      </button>
    </div>
  );
}

function StepMission({ onNext }: { onNext: () => void }) {
  return (
    <div className="text-center">
      <p className="hud-kicker text-kn-info">STEP 2 — MISSION BRIEFING</p>

      <h2 className="mt-5 text-2xl font-bold tracking-[0.14em] text-white md:text-3xl">
        COMMAND INTERFACE
      </h2>

      <div className="mx-auto mt-8 rounded-xl border border-kn-info/20 bg-kn-info/[0.04] px-6 py-5">
        <div className="flex items-center gap-2 text-left">
          <span className="text-kn-info">&#9654;</span>
          <span className="font-mono text-xs text-gray-400 tracking-wider">COMMAND PROMPT</span>
        </div>
        <p className="mt-3 text-left text-sm leading-7 text-gray-300">
          Enter a natural language scenario — describe the conflict, countries, and conditions.
        </p>
        <div className="mt-4 rounded-lg border border-dashed border-kn-info/30 bg-black/30 px-4 py-3 text-left">
          <p className="font-mono text-xs text-kn-friendly/80 italic">
            &quot;India-China border escalation in Ladakh with Pakistan joining as third front&quot;
          </p>
        </div>
      </div>

      <p className="mt-5 text-sm text-gray-500">
        Or use a <span className="text-kn-warning">preset scenario</span> from the cards below the prompt.
      </p>

      <div className="mt-2 animate-bounce text-kn-warning text-lg">&#8595;</div>

      <button onClick={onNext} className="onboarding-btn mt-6">
        NEXT
      </button>
    </div>
  );
}

function StepTactical({ onNext }: { onNext: () => void }) {
  const items = [
    { icon: "[ ~ ]", label: "AI ENRICHMENT", desc: "AI enriches your scenario with real-world data" },
    { icon: "[///]", label: "TACTICAL MAP", desc: "Watch the simulation unfold on an interactive map" },
    { icon: "[ ? ]", label: "LIVE INTEL", desc: "Chat with the AI to ask questions mid-simulation" },
    { icon: "<+/>", label: "FORK & BRANCH", desc: "Clone scenarios to explore alternate outcomes" },
  ];

  return (
    <div className="text-center">
      <p className="hud-kicker text-kn-info">STEP 3 — TACTICAL OVERVIEW</p>

      <h2 className="mt-5 text-2xl font-bold tracking-[0.14em] text-white md:text-3xl">
        WHAT TO EXPECT
      </h2>

      <div className="mx-auto mt-8 grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-left transition hover:border-kn-info/30"
          >
            <p className="font-mono text-lg text-kn-info">{item.icon}</p>
            <p className="mt-2 font-mono text-[10px] tracking-[0.22em] text-kn-warning">
              {item.label}
            </p>
            <p className="mt-2 text-sm leading-6 text-gray-400">{item.desc}</p>
          </div>
        ))}
      </div>

      <button onClick={onNext} className="onboarding-btn mt-8">
        NEXT
      </button>
    </div>
  );
}

function StepPowerUser({ onLaunch }: { onLaunch: () => void }) {
  const tips = [
    { key: "\u2318K", text: "Open the command palette" },
    { key: "CLONE", text: "Clone scenarios to explore variations" },
    { key: "SHARE", text: "Share briefings with your team" },
    { key: "PDF", text: "Export PDF reports of outcomes" },
  ];

  return (
    <div className="text-center">
      <p className="hud-kicker text-kn-info">STEP 4 — POWER USER TIPS</p>

      <h2 className="mt-5 text-2xl font-bold tracking-[0.14em] text-white md:text-3xl">
        ADVANCED OPS
      </h2>

      <div className="mx-auto mt-8 max-w-sm space-y-3">
        {tips.map((tip) => (
          <div
            key={tip.key}
            className="flex items-center gap-4 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3"
          >
            <span className="inline-block min-w-[3.5rem] rounded border border-kn-info/30 bg-kn-info/10 px-2 py-1 text-center font-mono text-xs text-kn-info">
              {tip.key}
            </span>
            <span className="text-sm text-gray-300">{tip.text}</span>
          </div>
        ))}
      </div>

      <button onClick={onLaunch} className="onboarding-btn-launch mt-10">
        LAUNCH
      </button>

      <p className="mt-4 font-mono text-[10px] tracking-[0.2em] text-gray-600">
        YOU CAN REPLAY THIS BRIEFING FROM SETTINGS
      </p>
    </div>
  );
}
