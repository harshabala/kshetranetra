"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import CommandPrompt from "@/components/CommandPrompt";
import ErrorBoundary from "@/components/ErrorBoundary";
import Globe from "@/components/Globe";
import ThemeToggle from "@/components/ThemeToggle";
import type { GlobeHandle } from "@/components/Globe";
import OnboardingOverlay from "@/components/OnboardingOverlay";
import ScenarioPresets from "@/components/ScenarioPresets";
import { createScenario, listScenarios } from "@/lib/api";
import type { ScenarioPreset } from "@/lib/scenarioPresets";
import type { Scenario } from "@/lib/types";

const telemetry = [
  { label: "World State", value: "LIVE CACHE" },
  { label: "LLM Stack", value: "MULTI-ADAPTER" },
  { label: "Geo Layer", value: "TACTICAL READY" },
];

/** Simple heuristic: map country/region keywords to approximate [lat, lng]. */
const REGION_COORDS: Record<string, [number, number]> = {
  india: [20.5, 78.9],
  china: [35.8, 104.1],
  pakistan: [30.4, 69.3],
  russia: [61.5, 105.3],
  ukraine: [48.4, 31.2],
  taiwan: [23.7, 120.9],
  iran: [32.4, 53.7],
  israel: [31.0, 34.8],
  "north korea": [40.3, 127.5],
  "south korea": [35.9, 127.8],
  japan: [36.2, 138.2],
  "united states": [39.8, -98.6],
  nato: [50.8, 4.4],
  europe: [50.1, 9.6],
  "middle east": [29.3, 47.5],
  "south china sea": [14.6, 114.3],
  arctic: [71.7, 25.0],
  africa: [2.0, 25.0],
  "south asia": [24.0, 78.0],
  "east asia": [35.0, 115.0],
  "southeast asia": [10.0, 106.0],
  korea: [37.5, 127.0],
  kashmir: [34.1, 76.1],
  tibet: [31.0, 88.8],
  gaza: [31.5, 34.5],
  crimea: [45.3, 34.1],
  balkans: [43.7, 20.5],
  baltic: [56.9, 24.1],
  persian: [27.0, 51.5],
};

const DEFAULT_CENTER: [number, number] = [20, 78];

function extractRegionCenter(prompt: string): [number, number] {
  const lower = prompt.toLowerCase();
  const matched: [number, number][] = [];

  for (const [keyword, coords] of Object.entries(REGION_COORDS)) {
    if (lower.includes(keyword)) {
      matched.push(coords);
    }
  }

  if (matched.length === 0) return DEFAULT_CENTER;
  if (matched.length === 1) return matched[0];

  // Midpoint of all matched regions
  const avgLat = matched.reduce((sum, c) => sum + c[0], 0) / matched.length;
  const avgLng = matched.reduce((sum, c) => sum + c[1], 0) / matched.length;
  return [avgLat, avgLng];
}

export default function Home() {
  const router = useRouter();
  const globeRef = useRef<GlobeHandle>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [recentScenarios, setRecentScenarios] = useState<Scenario[]>([]);
  const [launchLabel, setLaunchLabel] = useState<string | null>(null);

  useEffect(() => {
    listScenarios()
      .then((scenarios) => setRecentScenarios(scenarios.slice(0, 4)))
      .catch(() => setRecentScenarios([]));
  }, []);

  const handlePresetSelect = (preset: ScenarioPreset) => {
    handleSubmit(preset.prompt, [preset.region.lat, preset.region.lng]);
  };

  const handleSubmit = async (prompt: string, regionOverride?: [number, number]) => {
    setIsLoading(true);
    try {
      const [lat, lng] = regionOverride || extractRegionCenter(prompt);
      const scenario = await createScenario(prompt);

      // Kick off the globe zoom animation
      setIsZooming(true);
      setLaunchLabel("LOCKING THEATER...");
      globeRef.current?.zoomTo(lat, lng, 0.5, 2000);

      sessionStorage.setItem(
        "kn-transition",
        JSON.stringify({
          createdAt: Date.now(),
          label: "ACQUIRING THEATER",
        }),
      );

      // After zoom completes (~2s), navigate with coordinates
      window.setTimeout(() => setLaunchLabel("TRANSFERRING TO COMMAND MAP..."), 1200);
      window.setTimeout(() => {
        router.push(`/scenario/${scenario.id}?lat=${lat.toFixed(2)}&lng=${lng.toFixed(2)}`);
      }, 2200);
    } catch (error) {
      console.error("Failed to create scenario:", error);
      setIsLoading(false);
      setIsZooming(false);
      setLaunchLabel(null);
    }
  };

  return (
    <main className="hud-shell scanlines relative min-h-screen overflow-hidden">
      <OnboardingOverlay />
      <div className="absolute inset-0">
        <ErrorBoundary label="GLOBE">
          <Globe ref={globeRef} />
        </ErrorBoundary>
      </div>

      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[8%] top-[10%] h-80 w-80 rounded-full bg-kn-info/10 blur-3xl" />
        <div className="absolute bottom-[14%] right-[10%] h-72 w-72 rounded-full bg-kn-friendly/10 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[46rem] w-[46rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-kn-info/10" />
      </div>

      <div className="absolute left-0 right-0 top-0 z-10 flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:py-6 md:px-10">
        <div className="hud-panel w-full rounded-[28px] p-4 sm:w-[22rem] sm:p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <p className="hud-kicker text-kn-warning">Recent Scenarios</p>
            <Link href="/scenarios" className="font-mono text-[10px] tracking-[0.22em] text-kn-info hover:text-white">
              VIEW ALL
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {recentScenarios.length > 0 ? (
              recentScenarios.map((scenario) => (
                <Link
                  key={scenario.id}
                  href={`/scenario/${scenario.id}`}
                  className="block rounded-[20px] border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:border-kn-info/30 hover:bg-white/[0.05]"
                >
                  <p className="line-clamp-2 text-sm leading-6 text-white">{scenario.prompt_text}</p>
                  <div className="mt-3 flex items-center justify-between text-[10px] font-mono tracking-[0.2em] text-gray-500">
                    <span>{scenario.status.toUpperCase()}</span>
                    <span>{new Date(scenario.created_at).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="text-sm text-gray-500">No simulation runs have been archived yet.</p>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="hud-panel hidden rounded-[28px] px-5 py-4 lg:block">
            <div className="flex gap-5">
              {telemetry.map((item) => (
                <div key={item.label}>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-gray-500">{item.label.toUpperCase()}</p>
                  <p className="mt-2 text-sm text-kn-friendly">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-1">
            <ThemeToggle />
          </div>
        </div>
      </div>

      <div className="absolute left-1/2 top-8 z-10 w-[min(92vw,40rem)] -translate-x-1/2 px-4 text-center sm:px-0">
        <p className="hud-kicker text-kn-info/80">Strategic Simulation Command</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-[0.12em] text-[var(--kn-text)] sm:text-4xl md:text-6xl">
          KSHETRANETRA
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[var(--kn-muted)] md:text-base">
          LLM-powered geopolitical war gaming with cinematic globe ingress, AI world-state enrichment, tactical playback, and branching scenario analysis.
        </p>
      </div>

      <div className="absolute right-6 top-28 z-10 hidden w-[18rem] lg:block">
        <div className="hud-panel animate-kn-drift rounded-[28px] p-5">
          <p className="hud-kicker text-kn-hostile">Threat Monitor</p>
          <div className="mt-5 h-44 w-full hud-reticle">
            <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-kn-highlight/80 animate-kn-pulse" />
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-kn-info/25 to-transparent" />
            <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-kn-info/25 to-transparent" />
          </div>
          <p className="mt-4 text-sm text-gray-400">
            Monitor theaters, escalatory thresholds, and alliance shock paths before committing a simulation run.
          </p>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-4 pt-20 sm:px-6 sm:pb-6 sm:pt-28 md:px-10">
        <div className="mx-auto max-w-6xl">
          <CommandPrompt onSubmit={handleSubmit} isLoading={isLoading} />

          <p className="mt-4 text-center font-mono text-[10px] tracking-[0.24em] text-gray-600">
            — OR CHOOSE A PRESET SCENARIO BELOW —
          </p>

          <ScenarioPresets onSelect={handlePresetSelect} disabled={isLoading} />

          <div className="mt-5 grid gap-4 md:grid-cols-[1.4fr_0.6fr]">
            <div className="hud-panel rounded-[24px] px-5 py-4">
              <div className="flex items-center justify-between">
                <p className="hud-kicker text-kn-info">System Status</p>
                <p className="font-mono text-[10px] tracking-[0.24em] text-kn-friendly">ONLINE</p>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-gray-500">WORLD STATE DATE</p>
                  <p className="mt-2 text-sm text-white">{new Date().toISOString().split("T")[0]}</p>
                </div>
                <div className="rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-gray-500">MODE</p>
                  <p className="mt-2 text-sm text-white">TACTICAL STRATEGIC</p>
                </div>
                <div className="rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3">
                  <p className="font-mono text-[10px] tracking-[0.18em] text-gray-500">ARCHIVE</p>
                  <p className="mt-2 text-sm text-white">{recentScenarios.length} SCENARIOS</p>
                </div>
              </div>
            </div>

            <div className="hud-panel rounded-[24px] px-5 py-4">
              <div className="flex items-center justify-between">
                <p className="hud-kicker text-kn-warning">Access</p>
                <Link href="/settings" className="font-mono text-[10px] tracking-[0.24em] text-kn-info hover:text-white">
                  SETTINGS
                </Link>
              </div>
              <p className="mt-4 text-sm leading-7 text-gray-400">
                Configure the model provider stack, then use the command surface to create a new simulation branch.
              </p>
            </div>
          </div>

          {isLoading ? (
            <p className="mt-4 text-center font-mono text-xs tracking-[0.32em] text-kn-highlight animate-pulse">
              {launchLabel || "INITIALIZING SCENARIO..."}
            </p>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div
          className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center transition-all duration-[2000ms] ease-in-out ${
            isZooming
              ? "bg-[radial-gradient(circle_at_center,transparent_10%,rgba(4,6,13,0.6)_50%,rgba(4,6,13,0.95)_100%)]"
              : "bg-[radial-gradient(circle_at_center,rgba(72,175,255,0.14),rgba(6,8,18,0.9)_55%,rgba(4,6,13,0.98)_100%)]"
          }`}
        >
          <div className="hud-reticle h-48 w-48 animate-kn-pulse">
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-kn-highlight/40 to-transparent" />
            <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-kn-highlight/40 to-transparent" />
          </div>
        </div>
      ) : null}
    </main>
  );
}
