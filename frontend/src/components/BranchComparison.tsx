"use client";

import { useCallback, useEffect, useState } from "react";
import { compareRuns } from "@/lib/api";
import type { BranchComparisonResponse, ComparisonEvent } from "@/lib/types";
import { PanelCloseButton } from "@/components/ui";

interface Props {
  runA: string;
  runB: string;
  onClose: () => void;
}

function EventCard({
  event,
  accent,
}: {
  event: ComparisonEvent;
  accent: "amber" | "green" | "gray";
}) {
  const colorMap = {
    amber: {
      border: "border-kn-warning/30",
      bg: "bg-kn-warning/5",
      label: "text-kn-warning",
      dot: "bg-kn-warning",
    },
    green: {
      border: "border-kn-friendly/30",
      bg: "bg-kn-friendly/5",
      label: "text-kn-friendly",
      dot: "bg-kn-friendly",
    },
    gray: {
      border: "border-hairline",
      bg: "bg-white/[0.02]",
      label: "text-body",
      dot: "bg-canvas-mid",
    },
  };

  const c = colorMap[accent];

  return (
    <div className={`rounded border ${c.border} ${c.bg} px-3 py-2.5`}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
        <span className={`font-mono text-[11px] tracking-caption-mono-sm ${c.label} uppercase`}>
          {event.event_type}
        </span>
        <span className="ml-auto font-mono text-[11px] text-body-mid">
          STEP {event.step_number}
        </span>
      </div>
      <p className="text-xs leading-5 text-body">{event.description}</p>
      <div className="mt-1.5 flex items-center gap-3">
        <span className="font-mono text-[11px] text-body-mid">{event.sim_time}</span>
        {event.location ? (
          <span className="font-mono text-[11px] text-body-mid">
            {event.location.lat.toFixed(2)}, {event.location.lng.toFixed(2)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default function BranchComparison({ runA, runB, onClose }: Props) {
  const [data, setData] = useState<BranchComparisonResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    compareRuns([runA, runB])
      .then((result: any) => {
        if (!cancelled) {
          setData(result);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Comparison failed");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [runA, runB]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Close branch comparison modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" || ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget)) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <div className="relative mx-4 flex h-[85vh] w-full max-w-6xl flex-col overflow-hidden rounded border border-hairline bg-kn-bg">
        {/* Augmented corners */}
        <div className="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-kn-info" />
        <div className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-kn-info" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-kn-info" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-kn-info" />

        {/* Scan-line overlay */}
        <div className="pointer-events-none absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.05) 2px, rgba(255,255,255,0.05) 4px)",
        }} />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <div className="flex items-center gap-4">
            <span className="font-sans text-sm tracking-caption-mono-sm text-kn-info">
              BRANCH COMPARISON
            </span>
            {data ? (
              <div className="flex items-center gap-3">
                <span className="rounded-full border border-kn-warning/30 bg-kn-warning/10 px-2.5 py-0.5 font-mono text-[11px] tracking-caption-mono-sm text-kn-warning">
                  RUN A: {data.diff_summary.divergent_a_count} EVENTS
                </span>
                <span className="rounded-full border border-kn-friendly/30 bg-kn-friendly/10 px-2.5 py-0.5 font-mono text-[11px] tracking-caption-mono-sm text-kn-friendly">
                  RUN B: {data.diff_summary.divergent_b_count} EVENTS
                </span>
                <span className="rounded-full border border-hairline bg-white/5 px-2.5 py-0.5 font-mono text-[11px] tracking-caption-mono-sm text-body">
                  SHARED: {data.diff_summary.shared_event_count}
                </span>
              </div>
            ) : null}
          </div>
          <PanelCloseButton onClick={onClose} label="Close branch comparison" />
        </div>

        {/* Body */}
        {loading ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="font-mono text-xs tracking-[3px] text-kn-info animate-pulse">
              COMPUTING DIVERGENCE ANALYSIS...
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="font-mono text-xs text-kn-hostile">{error}</p>
          </div>
        ) : data ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Summary bar */}
            {data.diff_summary.divergence_step !== null ? (
              <div className="border-b border-hairline px-6 py-3">
                <p className="font-mono text-[11px] tracking-caption-mono-sm text-body">
                  {data.diff_summary.summary}
                </p>
              </div>
            ) : null}

            {/* Content area */}
            <div className="flex flex-col lg:flex-row flex-1 overflow-y-auto lg:overflow-hidden">
              {/* Run A column */}
              <div className="flex w-full lg:w-1/2 flex-col shrink-0 lg:shrink border-b lg:border-b-0 lg:border-r border-hairline">
                <div className="border-b border-hairline px-4 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] tracking-caption-mono-sm text-kn-warning">
                      RUN A
                    </span>
                    <span className="font-mono text-[11px] text-body-mid">
                      {data.run_a.total_steps ?? "?"} STEPS
                    </span>
                  </div>
                </div>
                <div className="flex-1 lg:overflow-y-auto px-4 py-3 space-y-2">
                  {/* Shared events */}
                  {data.shared_events.map((ev, i) => (
                    <EventCard key={`shared-a-${i}`} event={ev} accent="gray" />
                  ))}

                  {/* Divergence marker */}
                  {data.diff_summary.divergence_step !== null && data.divergent_events_a.length > 0 ? (
                    <div className="relative my-3 flex items-center gap-3">
                      <div className="flex-1 border-t border-dashed border-kn-hostile/40" />
                      <span className="font-mono text-[11px] tracking-caption-mono-sm text-kn-hostile">
                        DIVERGENCE POINT
                      </span>
                      <div className="flex-1 border-t border-dashed border-kn-hostile/40" />
                    </div>
                  ) : null}

                  {/* Divergent events */}
                  {data.divergent_events_a.map((ev, i) => (
                    <EventCard key={`div-a-${i}`} event={ev} accent="amber" />
                  ))}

                  {data.divergent_events_a.length === 0 && data.shared_events.length === 0 ? (
                    <p className="py-8 text-center font-mono text-[11px] text-body-mid tracking-caption-mono-sm">
                      NO EVENTS
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Run B column */}
              <div className="flex w-full lg:w-1/2 flex-col shrink-0 lg:shrink">
                <div className="border-b border-hairline px-4 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] tracking-caption-mono-sm text-kn-friendly">
                      RUN B
                    </span>
                    <span className="font-mono text-[11px] text-body-mid">
                      {data.run_b.total_steps ?? "?"} STEPS
                    </span>
                  </div>
                </div>
                <div className="flex-1 lg:overflow-y-auto px-4 py-3 space-y-2">
                  {/* Shared events */}
                  {data.shared_events.map((ev, i) => (
                    <EventCard key={`shared-b-${i}`} event={ev} accent="gray" />
                  ))}

                  {/* Divergence marker */}
                  {data.diff_summary.divergence_step !== null && data.divergent_events_b.length > 0 ? (
                    <div className="relative my-3 flex items-center gap-3">
                      <div className="flex-1 border-t border-dashed border-kn-hostile/40" />
                      <span className="font-mono text-[11px] tracking-caption-mono-sm text-kn-hostile">
                        DIVERGENCE POINT
                      </span>
                      <div className="flex-1 border-t border-dashed border-kn-hostile/40" />
                    </div>
                  ) : null}

                  {/* Divergent events */}
                  {data.divergent_events_b.map((ev, i) => (
                    <EventCard key={`div-b-${i}`} event={ev} accent="green" />
                  ))}

                  {data.divergent_events_b.length === 0 && data.shared_events.length === 0 ? (
                    <p className="py-8 text-center font-mono text-[11px] text-body-mid tracking-caption-mono-sm">
                      NO EVENTS
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Footer */}
        <div className="border-t border-hairline px-6 py-2.5 flex items-center justify-between">
          <span className="font-mono text-[11px] text-body-mid tracking-caption-mono-sm">
            ESC TO CLOSE
          </span>
          <span className="font-mono text-[11px] text-body-mid tracking-caption-mono-sm">
            KSHETRANETRA BRANCH DIFF
          </span>
        </div>
      </div>
    </div>
  );
}
