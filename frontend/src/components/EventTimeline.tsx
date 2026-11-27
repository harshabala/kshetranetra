"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SimulationEvent, EventDetail } from "@/lib/types";

/* ── colour mapping ─────────────────────────────────────────────── */

type EventCategory = "military" | "diplomatic" | "economic" | "intelligence" | "humanitarian";

const categoryColors: Record<EventCategory, { dot: string; border: string; badge: string; text: string; glow: string }> = {
  military:      { dot: "bg-kn-hostile",   border: "border-kn-hostile/40",   badge: "bg-kn-hostile/20 text-kn-hostile",   text: "text-kn-hostile",   glow: "" },
  diplomatic:    { dot: "bg-kn-friendly",  border: "border-kn-friendly/40",  badge: "bg-kn-friendly/20 text-kn-friendly", text: "text-kn-friendly",  glow: "" },
  economic:      { dot: "bg-kn-warning",   border: "border-kn-warning/40",   badge: "bg-kn-warning/20 text-kn-warning",   text: "text-kn-warning",   glow: "" },
  intelligence:  { dot: "bg-kn-info",      border: "border-kn-info/40",      badge: "bg-kn-info/20 text-kn-info",         text: "text-kn-info",      glow: "" },
  humanitarian:  { dot: "bg-kn-neutral",   border: "border-kn-neutral/40",   badge: "bg-kn-neutral/20 text-kn-neutral",   text: "text-kn-neutral",   glow: "" },
};

const categoryKeywords: Record<EventCategory, string[]> = {
  military:     ["combat", "military", "attack", "strike", "troops", "forces", "weapon", "missile", "naval", "army", "navy", "air force", "artillery", "infantry", "offensive", "defensive", "movement", "deployment"],
  diplomatic:   ["diplomatic", "diplomacy", "treaty", "agreement", "negotiation", "ambassador", "summit", "alliance", "ceasefire", "peace", "resolution"],
  economic:     ["economic", "economy", "trade", "supply", "sanction", "embargo", "financial", "market", "oil", "energy", "infrastructure", "blockade"],
  intelligence: ["intelligence", "cyber", "espionage", "surveillance", "reconnaissance", "intercept", "covert", "classified", "signal", "radar", "satellite"],
  humanitarian: ["humanitarian", "civilian", "refugee", "evacuation", "aid", "relief", "medical", "casualty", "crisis", "displacement"],
};

function categoriseEvent(event: EventDetail): EventCategory {
  const text = `${event.event_type} ${event.description} ${event.actors.join(" ")}`.toLowerCase();
  for (const [cat, keywords] of Object.entries(categoryKeywords) as [EventCategory, string[]][]) {
    if (keywords.some((kw) => text.includes(kw))) return cat;
  }
  return "military";
}

function significanceLevel(sig: EventDetail["significance"]): number {
  switch (sig) {
    case "critical": return 3;
    case "high":     return 3;
    case "medium":   return 2;
    case "low":      return 1;
    default:         return 1;
  }
}

/* ── flattened timeline node ────────────────────────────────────── */

interface TimelineNode {
  stepNumber: number;
  simTime: string;
  event: EventDetail;
  category: EventCategory;
  isBranch: boolean;
}

function buildNodes(events: SimulationEvent[]): TimelineNode[] {
  const nodes: TimelineNode[] = [];
  for (const step of events) {
    for (const ev of step.events) {
      const isBranch =
        (ev.outcome && ("_branch" in ev.outcome || "fork" in ev.outcome)) ||
        ev.event_type.toLowerCase().includes("branch") ||
        ev.event_type.toLowerCase().includes("fork") ||
        ev.description.toLowerCase().includes("branch") ||
        ev.description.toLowerCase().includes("fork");
      nodes.push({
        stepNumber: step.step_number,
        simTime: step.sim_time,
        event: ev,
        category: categoriseEvent(ev),
        isBranch: Boolean(isBranch),
      });
    }
  }
  return nodes;
}

/* ── zoom presets ────────────────────────────────────────────────── */

const ZOOM_LEVELS = [48, 72, 112, 160, 220];
const DEFAULT_ZOOM_INDEX = 2;

/* ── component ──────────────────────────────────────────────────── */

interface Props {
  events: SimulationEvent[];
  currentStep: number;
  onStepSelect: (step: number) => void;
}

export default function EventTimeline({ events, currentStep, onStepSelect }: Props) {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [zoomIndex, setZoomIndex] = useState(DEFAULT_ZOOM_INDEX);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const prevStepRef = useRef(currentStep);

  const nodes = useMemo(() => buildNodes(events), [events]);
  const spacing = ZOOM_LEVELS[zoomIndex];

  // Scroll to current step on step change
  useEffect(() => {
    if (currentStep !== prevStepRef.current) {
      prevStepRef.current = currentStep;
      // Find the first node for this step
      const targetEl = activeRef.current;
      if (targetEl && containerRef.current) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }, [currentStep]);

  const handleZoomIn = useCallback(() => {
    setZoomIndex((prev) => Math.min(prev + 1, ZOOM_LEVELS.length - 1));
  }, []);

  const handleZoomOut = useCallback(() => {
    setZoomIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const toggleExpand = useCallback((idx: number) => {
    setExpandedIdx((prev) => (prev === idx ? null : idx));
  }, []);

  if (nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
          NO EVENTS RECORDED
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex h-full flex-col">
      {/* Zoom controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1">
        <button
          type="button"
          aria-label="Zoom in timeline"
          onClick={handleZoomIn}
          disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
          className="flex h-6 w-6 items-center justify-center rounded border border-hairline bg-kn-bg/80 font-mono text-xs text-body transition hover:border-kn-info/40 hover:text-kn-info disabled:opacity-30 disabled:hover:border-hairline disabled:hover:text-body"
          title="Zoom in (more detail)"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out timeline"
          onClick={handleZoomOut}
          disabled={zoomIndex <= 0}
          className="flex h-6 w-6 items-center justify-center rounded border border-hairline bg-kn-bg/80 font-mono text-xs text-body transition hover:border-kn-info/40 hover:text-kn-info disabled:opacity-30 disabled:hover:border-hairline disabled:hover:text-body"
          title="Zoom out (compact)"
        >
          &minus;
        </button>
      </div>

      {/* Scrollable timeline area */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-6 timeline-scroll"
      >
        <div className="relative mx-auto" style={{ maxWidth: 640 }}>
          {/* Spine */}
          <div
            className="absolute left-1/2 top-0 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-kn-friendly/40 to-transparent"
            style={{ height: nodes.length * spacing + 40 }}
          />

          {/* Nodes */}
          {nodes.map((node, idx) => {
            const isLeft = idx % 2 === 0;
            const isCurrent = node.stepNumber === currentStep;
            const isPast = node.stepNumber < currentStep;
            const isFuture = node.stepNumber > currentStep;
            const isExpanded = expandedIdx === idx;
            const colors = categoryColors[node.category];

            // Determine the first node for the current step (for scroll ref)
            const isFirstCurrent = isCurrent && (idx === 0 || nodes[idx - 1].stepNumber !== currentStep);

            const opacityClass = isFuture
              ? "opacity-25"
              : isPast
                ? "opacity-60"
                : "opacity-100";

            return (
              <div
                key={idx}
                ref={isFirstCurrent ? activeRef : undefined}
                className={`timeline-node-enter relative flex items-start ${opacityClass}`}
                style={{
                  top: idx * spacing,
                  height: spacing,
                  animationDelay: `${idx * 40}ms`,
                }}
              >
                {/* Dot on spine */}
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Jump to step ${node.stepNumber}`}
                  className="absolute left-1/2 top-0 z-10 -translate-x-1/2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze rounded-full"
                  onClick={() => onStepSelect(node.stepNumber)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStepSelect(node.stepNumber);
                    }
                  }}
                >
                  {/* Branch fork icon */}
                  {node.isBranch && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 font-mono text-[11px] text-kn-info">
                      &#x2442;
                    </div>
                  )}

                  {/* Outer glow ring for current */}
                  {isCurrent && (
                    <div
                      className={`absolute inset-0 -m-1.5 rounded-full ${colors.dot} timeline-dot-pulse`}
                      style={{ opacity: 0.3 }}
                    />
                  )}

                  {/* Dot */}
                  <div
                    className={`h-3 w-3 rounded-full border-2 border-kn-bg ${colors.dot} transition-all ${
                      isCurrent ? `${colors.glow} scale-125` : ""
                    }`}
                  />
                </div>

                {/* Connector line + Card */}
                <div
                  className={`absolute top-0.5 flex items-start ${ isLeft ? "right-1/2 mr-4 flex-row-reverse" : "left-1/2 ml-4 flex-row" }`}
                  style={{ width: "calc(50% - 24px)" }}
                >
                  {/* Connector line */}
                  <div
                    className={`mt-1.5 h-px w-4 shrink-0 ${ isCurrent ? "bg-kn-friendly/60" : "bg-white/10" }`}
                  />

                  {/* Card */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    aria-label={`Toggle event at step ${node.stepNumber}`}
                    className={`min-w-0 flex-1 cursor-pointer rounded border px-3 py-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze ${
                      node.isBranch
                        ? "border-kn-info/50 bg-kn-info/5"
                        : isCurrent
                          ? `${colors.border} bg-white/[0.06] ${colors.glow}`
                          : "border-hairline bg-white/[0.03] hover:bg-white/[0.05]"
                    }`}
                    onClick={() => toggleExpand(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExpand(idx);
                      }
                    }}
                  >
                    {/* Time label */}
                    <div className="mb-1 flex items-center gap-2">
                      <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
                        {formatSimTime(node.simTime)}
                      </span>
                      {/* Event type badge */}
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] tracking-caption-mono-sm ${colors.badge}`}
                      >
                        {node.category.toUpperCase()}
                      </span>
                      {node.isBranch && (
                        <span className="rounded-full bg-kn-info/20 px-1.5 py-0.5 font-mono text-[11px] tracking-caption-mono-sm text-kn-info">
                          FORK
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    <p
                      className={`text-[11px] leading-[1.5] text-body ${ isExpanded ? "" : "line-clamp-2" }`}
                    >
                      {node.event.description}
                    </p>

                    {/* Actors */}
                    {node.event.actors.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {node.event.actors.map((actor, ai) => (
                          <span
                            key={ai}
                            className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid"
                          >
                            {actor}
                            {ai < node.event.actors.length - 1 ? " /" : ""}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Significance */}
                    <div className="mt-1.5 flex items-center gap-0.5">
                      {Array.from({ length: 3 }).map((_, si) => (
                        <div
                          key={si}
                          className={`h-1 w-3 rounded-full ${ si < significanceLevel(node.event.significance) ? colors.dot : "bg-white/10" }`}
                        />
                      ))}
                      <span className="ml-1.5 font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
                        {node.event.significance?.toUpperCase() || "LOW"}
                      </span>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && node.event.location && (
                      <div className="mt-2 border-t border-hairline pt-2">
                        <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
                          LOC: {node.event.location.lat.toFixed(2)}, {node.event.location.lng.toFixed(2)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Bottom spacer */}
          <div style={{ height: spacing }} />
        </div>
      </div>
    </div>
  );
}

/* ── helpers ─────────────────────────────────────────────────────── */

function formatSimTime(simTime: string): string {
  // Try to parse "Day X" or similar patterns, otherwise show as-is uppercase
  const dayMatch = simTime.match(/day\s*(\d+)/i);
  if (dayMatch) return `DAY ${dayMatch[1]}`;

  const hourMatch = simTime.match(/hour\s*(\d+)/i);
  if (hourMatch) return `HOUR ${hourMatch[1]}`;

  // If it looks like a date string, abbreviate
  if (simTime.includes("T") || simTime.includes("-")) {
    try {
      const d = new Date(simTime);
      if (!isNaN(d.getTime())) {
        return `D+${Math.floor((d.getTime() - new Date(0).getTime()) / 86400000)}`;
      }
    } catch {
      // ignore
    }
  }

  return simTime.toUpperCase().slice(0, 12);
}
