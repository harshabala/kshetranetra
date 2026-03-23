"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { memo, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import StatusBadge from "@/components/StatusBadge";
import { getScenario, getScenarioPlayback, listScenarios } from "@/lib/api";
import type { Scenario, ScenarioPlayback } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface ScenarioData {
  scenario: Scenario;
  playback: ScenarioPlayback | null;
  error: string | null;
}

interface EventBreakdown {
  [eventType: string]: number;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function flatEvents(playback: ScenarioPlayback | null) {
  if (!playback) return [];
  return playback.steps.flatMap((s) =>
    (s.events || []).map((ev) => ({ ...ev, step_number: s.step_number, sim_time: s.sim_time })),
  );
}

function eventBreakdown(playback: ScenarioPlayback | null): EventBreakdown {
  const events = flatEvents(playback);
  const counts: EventBreakdown = {};
  for (const ev of events) {
    const t = ev.event_type || "unknown";
    counts[t] = (counts[t] || 0) + 1;
  }
  return counts;
}

function simDurationDays(playback: ScenarioPlayback | null): number {
  if (!playback || playback.steps.length === 0) return 0;
  const first = playback.steps[0].sim_time;
  const last = playback.steps[playback.steps.length - 1].sim_time;
  const d1 = new Date(first).getTime();
  const d2 = new Date(last).getTime();
  if (isNaN(d1) || isNaN(d2)) return playback.steps.length;
  return Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
}

function topEvents(
  playback: ScenarioPlayback | null,
  count: number,
): { event_type: string; description: string; significance: string }[] {
  const events = flatEvents(playback);
  const significanceOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  return events
    .sort((a, b) => (significanceOrder[a.significance] ?? 4) - (significanceOrder[b.significance] ?? 4))
    .slice(0, count)
    .map((ev) => ({
      event_type: ev.event_type,
      description: ev.description,
      significance: ev.significance,
    }));
}

const SIGNIFICANCE_COLORS: Record<string, string> = {
  critical: "text-kn-hostile",
  high: "text-kn-warning",
  medium: "text-kn-highlight",
  low: "text-gray-400",
};

const BAR_COLORS = [
  "bg-kn-info",
  "bg-kn-friendly",
  "bg-kn-warning",
  "bg-kn-hostile",
  "bg-kn-highlight",
  "bg-kn-neutral",
];

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function EventTypeBar({ breakdown, total }: { breakdown: EventBreakdown; total: number }) {
  const entries = Object.entries(breakdown).sort((a, b) => b[1] - a[1]);
  if (total === 0) return <div className="h-2 w-full rounded bg-white/5" />;

  return (
    <div className="space-y-1.5">
      <div className="flex h-2 w-full overflow-hidden rounded">
        {entries.map(([type, count], i) => (
          <div
            key={type}
            className={`${BAR_COLORS[i % BAR_COLORS.length]} transition-all`}
            style={{ width: `${(count / total) * 100}%` }}
            title={`${type}: ${count}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {entries.map(([type, count], i) => (
          <div key={type} className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} />
            <span className="font-mono text-[8px] tracking-[0.18em] text-gray-500 uppercase">
              {type} ({count})
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const ScenarioColumn = memo(function ScenarioColumn({ data }: { data: ScenarioData }) {
  const { scenario, playback, error } = data;
  const events = flatEvents(playback);
  const breakdown = eventBreakdown(playback);
  const duration = simDurationDays(playback);
  const top3 = topEvents(playback, 3);

  return (
    <div className="flex flex-col rounded border border-white/10 bg-white/[0.02] overflow-hidden">
      {/* Column header */}
      <div className="border-b border-white/10 px-4 py-3 bg-white/[0.02]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="font-mono text-[10px] tracking-[0.22em] text-kn-info truncate">
            {scenario.prompt_text.length > 60
              ? scenario.prompt_text.slice(0, 60) + "..."
              : scenario.prompt_text}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={scenario.status} />
        </div>
      </div>

      {/* Column body */}
      <div className="flex-1 px-4 py-3 space-y-4">
        {error ? (
          <p className="font-mono text-[10px] text-kn-hostile">{error}</p>
        ) : !playback ? (
          <p className="font-mono text-[10px] text-gray-600 tracking-[0.2em]">NO RUN DATA</p>
        ) : (
          <>
            {/* Run status */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="font-mono text-[8px] tracking-[0.22em] text-gray-500 mb-1">TOTAL EVENTS</p>
                <p className="font-mono text-lg text-kn-info">{events.length}</p>
              </div>
              <div>
                <p className="font-mono text-[8px] tracking-[0.22em] text-gray-500 mb-1">SIM DAYS</p>
                <p className="font-mono text-lg text-kn-friendly">{duration}</p>
              </div>
              <div>
                <p className="font-mono text-[8px] tracking-[0.22em] text-gray-500 mb-1">STEPS</p>
                <p className="font-mono text-lg text-kn-warning">
                  {playback.run.total_steps ?? playback.steps.length}
                </p>
              </div>
            </div>

            {/* Event type breakdown */}
            <div>
              <p className="font-mono text-[8px] tracking-[0.22em] text-gray-500 mb-2">EVENT BREAKDOWN</p>
              <EventTypeBar breakdown={breakdown} total={events.length} />
            </div>

            {/* Top 3 events */}
            <div>
              <p className="font-mono text-[8px] tracking-[0.22em] text-gray-500 mb-2">
                TOP EVENTS BY SIGNIFICANCE
              </p>
              {top3.length > 0 ? (
                <div className="space-y-2">
                  {top3.map((ev, i) => (
                    <div
                      key={i}
                      className="rounded border border-white/5 bg-white/[0.02] px-3 py-2"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`font-mono text-[8px] tracking-[0.18em] uppercase ${SIGNIFICANCE_COLORS[ev.significance] || "text-gray-400"}`}
                        >
                          {ev.significance}
                        </span>
                        <span className="font-mono text-[8px] tracking-[0.18em] text-gray-600 uppercase">
                          {ev.event_type}
                        </span>
                      </div>
                      <p className="text-[11px] leading-4 text-gray-300">
                        {ev.description.length > 120
                          ? ev.description.slice(0, 120) + "..."
                          : ev.description}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-[9px] text-gray-600">No events recorded</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
});

function ComparisonSummary({ datasets }: { datasets: ScenarioData[] }) {
  const insights = useMemo(() => {
    const lines: string[] = [];
    const withPlayback = datasets.filter((d) => d.playback);
    if (withPlayback.length < 2) return ["Insufficient data for comparison -- at least 2 scenarios with completed runs are needed."];

    // Event count comparison
    const eventCounts = withPlayback.map((d) => ({
      name: d.scenario.prompt_text.slice(0, 40),
      count: flatEvents(d.playback).length,
    }));
    const sorted = [...eventCounts].sort((a, b) => b.count - a.count);
    if (sorted.length >= 2) {
      const diff = sorted[0].count - sorted[1].count;
      if (diff > 0) {
        lines.push(
          `"${sorted[0].name}..." produced ${diff} more event(s) than "${sorted[1].name}..." (${sorted[0].count} vs ${sorted[1].count}).`,
        );
      } else {
        lines.push(
          `"${sorted[0].name}..." and "${sorted[1].name}..." produced the same number of events (${sorted[0].count}).`,
        );
      }
    }

    // Duration comparison
    const durations = withPlayback.map((d) => ({
      name: d.scenario.prompt_text.slice(0, 40),
      days: simDurationDays(d.playback),
    }));
    const sortedDur = [...durations].sort((a, b) => b.days - a.days);
    if (sortedDur.length >= 2 && sortedDur[0].days !== sortedDur[1].days) {
      lines.push(
        `"${sortedDur[0].name}..." had longer duration (${sortedDur[0].days} day(s) vs ${sortedDur[1].days} day(s)).`,
      );
    }

    // Event type diversity
    const diversities = withPlayback.map((d) => ({
      name: d.scenario.prompt_text.slice(0, 40),
      types: Object.keys(eventBreakdown(d.playback)).length,
    }));
    const sortedDiv = [...diversities].sort((a, b) => b.types - a.types);
    if (sortedDiv.length >= 2 && sortedDiv[0].types !== sortedDiv[1].types) {
      lines.push(
        `"${sortedDiv[0].name}..." had greater event diversity (${sortedDiv[0].types} type(s) vs ${sortedDiv[1].types} type(s)).`,
      );
    }

    // Significance comparison
    for (const d of withPlayback) {
      const crits = flatEvents(d.playback).filter((e) => e.significance === "critical").length;
      if (crits > 0) {
        lines.push(`"${d.scenario.prompt_text.slice(0, 40)}..." had ${crits} critical event(s).`);
      }
    }

    return lines.length > 0 ? lines : ["Scenarios are comparable but no significant differences detected."];
  }, [datasets]);

  return (
    <div className="rounded border border-white/10 bg-white/[0.02] p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="h-px flex-1 bg-kn-info/20" />
        <span className="font-mono text-[10px] tracking-[0.3em] text-kn-info">
          COMPARISON ANALYSIS
        </span>
        <div className="h-px flex-1 bg-kn-info/20" />
      </div>
      <div className="space-y-2">
        {insights.map((line, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-kn-info/60" />
            <p className="font-mono text-[11px] leading-5 text-gray-300">{line}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Scenario Selector                                                  */
/* ------------------------------------------------------------------ */

function ScenarioSelector({
  onCompare,
}: {
  onCompare: (ids: string[]) => void;
}) {
  const [allScenarios, setAllScenarios] = useState<Scenario[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listScenarios()
      .then(setAllScenarios)
      .catch(() => setAllScenarios([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allScenarios.filter(
      (s) => !selected.includes(s.id) && (!q || s.prompt_text.toLowerCase().includes(q)),
    );
  }, [allScenarios, selected, search]);

  const selectedScenarios = useMemo(
    () => allScenarios.filter((s) => selected.includes(s.id)),
    [allScenarios, selected],
  );

  const addScenario = useCallback((id: string) => {
    setSelected((prev) => (prev.length < 4 ? [...prev, id] : prev));
    setSearch("");
  }, []);

  const removeScenario = useCallback((id: string) => {
    setSelected((prev) => prev.filter((x) => x !== id));
  }, []);

  return (
    <div className="rounded border border-white/10 bg-white/[0.02] p-5">
      <p className="font-mono text-[10px] tracking-[0.3em] text-kn-warning mb-4">
        SELECT SCENARIOS TO COMPARE (2-4)
      </p>

      {/* Selected chips */}
      {selectedScenarios.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {selectedScenarios.map((s) => (
            <div
              key={s.id}
              className="flex items-center gap-2 rounded-full border border-kn-info/30 bg-kn-info/10 px-3 py-1.5"
            >
              <span className="font-mono text-[10px] tracking-[0.15em] text-kn-info truncate max-w-[200px]">
                {s.prompt_text.slice(0, 40)}...
              </span>
              <button
                type="button"
                onClick={() => removeScenario(s.id)}
                className="font-mono text-[10px] text-kn-hostile hover:text-white transition"
              >
                X
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Search + dropdown */}
      {selected.length < 4 && (
        <div className="mb-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search scenarios..."
            className="w-full rounded border border-white/10 bg-black/40 px-3 py-2 font-mono text-xs text-gray-200 placeholder:text-gray-600 outline-none focus:border-kn-info/40 transition"
          />
          {!loading && (
            <div className="mt-2 max-h-[200px] overflow-y-auto rounded border border-white/5 bg-black/30">
              {filtered.length === 0 ? (
                <p className="px-3 py-4 text-center font-mono text-[10px] text-gray-600">
                  {allScenarios.length === 0 ? "No scenarios available" : "No matching scenarios"}
                </p>
              ) : (
                filtered.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addScenario(s.id)}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-white/[0.04] border-b border-white/5 last:border-b-0"
                  >
                    <span className="font-mono text-[10px] text-kn-friendly">+</span>
                    <span className="flex-1 font-mono text-[11px] text-gray-300 truncate">
                      {s.prompt_text}
                    </span>
                    <StatusBadge status={s.status} />
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Compare button */}
      <button
        type="button"
        disabled={selected.length < 2}
        onClick={() => onCompare(selected)}
        className="rounded-full border border-kn-info/40 bg-kn-info/10 px-6 py-2.5 font-mono text-[10px] tracking-[0.24em] text-kn-info transition hover:border-kn-info/60 hover:bg-kn-info/20 disabled:border-gray-800 disabled:bg-transparent disabled:text-gray-600 disabled:cursor-not-allowed"
      >
        COMPARE {selected.length > 0 ? `(${selected.length})` : ""}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main page (inner, uses useSearchParams)                            */
/* ------------------------------------------------------------------ */

function ComparePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const scenarioIds = useMemo(() => {
    const raw = searchParams.get("scenarios");
    if (!raw) return [];
    return raw.split(",").filter(Boolean).slice(0, 4);
  }, [searchParams]);

  const [datasets, setDatasets] = useState<ScenarioData[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch scenario data when IDs change
  useEffect(() => {
    if (scenarioIds.length === 0) {
      setDatasets([]);
      return;
    }

    let cancelled = false;
    setLoading(true);

    Promise.all(
      scenarioIds.map(async (id) => {
        try {
          const scenario = await getScenario(id);
          let playback: ScenarioPlayback | null = null;
          try {
            playback = await getScenarioPlayback(id);
          } catch {
            // No run data available
          }
          return { scenario, playback, error: null } as ScenarioData;
        } catch {
          return {
            scenario: {
              id,
              prompt_text: "Failed to load",
              status: "error",
              time_resolution: "unknown",
              world_state_snapshot: null,
              created_at: new Date().toISOString(),
            },
            playback: null,
            error: "Failed to fetch scenario data",
          } as ScenarioData;
        }
      }),
    ).then((results) => {
      if (!cancelled) {
        setDatasets(results);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [scenarioIds]);

  const handleCompare = useCallback(
    (ids: string[]) => {
      router.push(`/compare?scenarios=${ids.join(",")}`);
    },
    [router],
  );

  return (
    <div className="hud-shell scanlines min-h-screen bg-kn-bg px-6 py-8 md:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/scenarios"
            className="font-mono text-xs tracking-[0.22em] text-kn-info hover:text-white transition"
          >
            &larr; BACK TO LIBRARY
          </Link>
          <div className="mt-6 flex items-center gap-4">
            <h1 className="font-sans text-2xl tracking-[0.15em] text-white md:text-3xl">
              SCENARIO COMPARISON
            </h1>
            <span className="font-mono text-[10px] tracking-[0.3em] text-gray-600">
              // KSHETRANETRA
            </span>
            <div className="ml-auto">
              <Link
                href="/alliances"
                className="px-3 py-1.5 text-xs font-mono tracking-wider border border-white/10 rounded hover:border-[#00e5ff]/40 hover:text-[#00e5ff] transition-colors"
              >
                ALLIANCES
              </Link>
            </div>
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-400">
            Compare side-by-side outcomes across multiple scenarios to identify
            divergent strategies and outcome patterns.
          </p>
        </div>

        {/* Scenario selector when no IDs */}
        {scenarioIds.length === 0 && (
          <ScenarioSelector onCompare={handleCompare} />
        )}

        {/* Loading state */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <p className="font-mono text-xs tracking-[3px] text-kn-info animate-pulse">
              LOADING SCENARIO DATA...
            </p>
          </div>
        )}

        {/* Comparison grid */}
        {!loading && datasets.length > 0 && (
          <>
            {/* Selector to change scenarios */}
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] tracking-[0.22em] text-gray-500">
                  COMPARING {datasets.length} SCENARIO{datasets.length !== 1 ? "S" : ""}
                </span>
              </div>
              <button
                type="button"
                onClick={() => router.push("/compare")}
                className="rounded-full border border-white/10 px-4 py-2 font-mono text-[10px] tracking-[0.22em] text-gray-400 transition hover:border-kn-info/30 hover:text-kn-info"
              >
                CHANGE SELECTION
              </button>
            </div>

            {/* Grid */}
            <div
              className="grid gap-4 mb-8"
              style={{
                gridTemplateColumns: `repeat(${Math.min(datasets.length, 4)}, minmax(0, 1fr))`,
              }}
            >
              {datasets.map((data) => (
                <ScenarioColumn key={data.scenario.id} data={data} />
              ))}
            </div>

            {/* Comparison summary */}
            <ComparisonSummary datasets={datasets} />
          </>
        )}

        {/* Footer */}
        <div className="mt-8 flex items-center justify-between border-t border-white/5 pt-4">
          <span className="font-mono text-[9px] text-gray-600 tracking-[0.2em]">
            KSHETRANETRA MULTI-SCENARIO COMPARISON
          </span>
          <span className="font-mono text-[9px] text-gray-600 tracking-[0.2em]">
            {datasets.length > 0 ? `${datasets.length} SCENARIOS LOADED` : "AWAITING SELECTION"}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page export with Suspense boundary                                 */
/* ------------------------------------------------------------------ */

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-kn-bg">
          <p className="font-mono text-xs tracking-[3px] text-kn-info animate-pulse">
            INITIALIZING COMPARISON MODULE...
          </p>
        </div>
      }
    >
      <ComparePageInner />
    </Suspense>
  );
}
