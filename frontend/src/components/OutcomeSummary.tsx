"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { EventDetail, SimulationEvent } from "@/lib/types";

type Verdict =
  | "DECISIVE VICTORY"
  | "PYRRHIC VICTORY"
  | "TACTICAL ADVANTAGE"
  | "STALEMATE"
  | "STRATEGIC DEFEAT"
  | "TOTAL DEFEAT";

interface OutcomeSummaryProps {
  events: SimulationEvent[];
  scenarioPrompt: string;
  onDismiss: () => void;
  onFork?: () => void;
}

const POSITIVE_KEYWORDS = [
  "victory",
  "success",
  "advance",
  "capture",
  "liberat",
  "breakthrough",
  "reinforc",
  "secured",
  "dominat",
  "neutraliz",
];
const NEGATIVE_KEYWORDS = [
  "defeat",
  "loss",
  "retreat",
  "surrend",
  "capitulat",
  "rout",
  "overrun",
  "collaps",
  "withdraw",
  "abandon",
];
const ESCALATION_KEYWORDS = ["escalat", "nuclear", "strategic", "wmd", "chemical", "biological"];
const CASUALTY_KEYWORDS = ["casualt", "loss", "destroy", "killed", "wounded", "attrition", "sunk"];
const SIGNIFICANT_KEYWORDS = [
  "decisive",
  "critical",
  "major",
  "turning_point",
  "breakthrough",
  "strategic",
  "nuclear",
  "ceasefire",
  "surrender",
  "escalat",
];

function matchesKeywords(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

function flattenAllDetails(events: SimulationEvent[]): EventDetail[] {
  return events.flatMap((step) => step.events);
}

function computeVerdict(allDetails: EventDetail[]): Verdict {
  let positiveScore = 0;
  let negativeScore = 0;
  let escalationCount = 0;

  for (const detail of allDetails) {
    const text = `${detail.event_type} ${detail.description}`;
    if (matchesKeywords(text, POSITIVE_KEYWORDS)) positiveScore++;
    if (matchesKeywords(text, NEGATIVE_KEYWORDS)) negativeScore++;
    if (matchesKeywords(text, ESCALATION_KEYWORDS)) escalationCount++;
  }

  // Weight by significance
  for (const detail of allDetails) {
    const text = `${detail.event_type} ${detail.description}`;
    const weight = detail.significance === "critical" ? 3 : detail.significance === "high" ? 2 : 1;
    if (matchesKeywords(text, POSITIVE_KEYWORDS)) positiveScore += weight - 1;
    if (matchesKeywords(text, NEGATIVE_KEYWORDS)) negativeScore += weight - 1;
  }

  const ratio = positiveScore + negativeScore > 0 ? positiveScore / (positiveScore + negativeScore) : 0.5;

  if (ratio >= 0.75) {
    return escalationCount > allDetails.length * 0.2 ? "PYRRHIC VICTORY" : "DECISIVE VICTORY";
  }
  if (ratio >= 0.55) return "TACTICAL ADVANTAGE";
  if (ratio >= 0.4) return "STALEMATE";
  if (ratio >= 0.2) return "STRATEGIC DEFEAT";
  return "TOTAL DEFEAT";
}

function verdictColor(verdict: Verdict): string {
  switch (verdict) {
    case "DECISIVE VICTORY":
    case "TACTICAL ADVANTAGE":
      return "#00FF88";
    case "PYRRHIC VICTORY":
    case "STALEMATE":
      return "#FFCC00";
    case "STRATEGIC DEFEAT":
    case "TOTAL DEFEAT":
      return "#FF0044";
  }
}

function verdictGlow(verdict: Verdict): string {
  const color = verdictColor(verdict);
  return `0 0 20px ${color}44, 0 0 60px ${color}22`;
}

function getSignificantEvents(
  events: SimulationEvent[],
  maxCount: number,
): { step_number: number; sim_time: string; detail: EventDetail }[] {
  const candidates: { step_number: number; sim_time: string; detail: EventDetail; score: number }[] = [];

  for (const step of events) {
    for (const detail of step.events) {
      let score = 0;
      const text = `${detail.event_type} ${detail.description}`;
      if (matchesKeywords(text, SIGNIFICANT_KEYWORDS)) score += 3;
      if (detail.significance === "critical") score += 4;
      else if (detail.significance === "high") score += 2;
      else if (detail.significance === "medium") score += 1;

      if (score > 0) {
        candidates.push({ step_number: step.step_number, sim_time: step.sim_time, detail, score });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, maxCount);
}

export default function OutcomeSummary({ events, scenarioPrompt, onDismiss, onFork }: OutcomeSummaryProps) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const allDetails = useMemo(() => flattenAllDetails(events), [events]);
  const verdict = useMemo(() => computeVerdict(allDetails), [allDetails]);
  const color = verdictColor(verdict);
  const glow = verdictGlow(verdict);

  const totalDays = useMemo(() => {
    if (events.length === 0) return "N/A";
    const last = events[events.length - 1];
    return last.sim_time || "N/A";
  }, [events]);

  const totalEvents = allDetails.length;

  const escalationCount = useMemo(
    () =>
      allDetails.filter((d) => matchesKeywords(`${d.event_type} ${d.description}`, ESCALATION_KEYWORDS)).length,
    [allDetails],
  );

  const casualtyIndicators = useMemo(
    () =>
      allDetails.filter((d) => matchesKeywords(`${d.event_type} ${d.description}`, CASUALTY_KEYWORDS)).length,
    [allDetails],
  );

  const highlights = useMemo(() => getSignificantEvents(events, 5), [events]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 300);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center"
      style={{ pointerEvents: visible ? "auto" : "none" }}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-canvas/70 backdrop-blur-sm transition-opacity duration-300"
        style={{ opacity: visible ? 1 : 0 }}
        role="button"
        tabIndex={0}
        aria-label="Dismiss outcome summary"
        onClick={handleDismiss}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleDismiss();
          }
        }}
      />

      {/* Panel */}
      <div
        className="relative w-full max-w-5xl mx-4 mb-0 transition-all duration-500 ease-out"
        style={{
          transform: visible ? "translateY(0)" : "translateY(100%)",
          opacity: visible ? 1 : 0,
        }}
      >
        {/* Scanline overlay */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,255,65,0.015) 2px, rgba(0,255,65,0.015) 4px)",
          }}
        />

        <div className="relative rounded-t-lg border border-b-0 border-hairline bg-canvas/95 backdrop-blur-md overflow-hidden">
          {/* Corner accents */}
          <div className="pointer-events-none absolute left-0 top-0 h-6 w-6 border-l-2 border-t-2" style={{ borderColor: color }} />
          <div className="pointer-events-none absolute right-0 top-0 h-6 w-6 border-r-2 border-t-2" style={{ borderColor: color }} />
          <div className="pointer-events-none absolute bottom-0 left-0 h-6 w-6 border-b-2 border-l-2" style={{ borderColor: color }} />
          <div className="pointer-events-none absolute bottom-0 right-0 h-6 w-6 border-b-2 border-r-2" style={{ borderColor: color }} />

          {/* Top border glow */}
          <div
            className="absolute top-0 left-0 right-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent, ${color}88, transparent)` }}
          />

          <div className="p-6 md:p-8 max-h-[80vh] overflow-y-auto">
            {/* Header */}
            <div className="text-center mb-6">
              <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-1">
                SIMULATION OUTCOME
              </p>
              <p className="font-sans text-[11px] tracking-caption-mono-sm text-body truncate max-w-2xl mx-auto">
                {scenarioPrompt.toUpperCase()}
              </p>
            </div>

            {/* Verdict badge */}
            <div className="flex justify-center mb-8">
              <div
                className="relative px-8 py-4 rounded border-2 font-sans text-xl md:text-2xl tracking-caption-mono-sm font-normal transition-all duration-500"
                style={{
                  borderColor: color,
                  color,
                  boxShadow: glow,
                  textShadow: `0 0 10px ${color}66`,
                }}
              >
                {/* Pulsing ring */}
                <div
                  className="absolute inset-0 rounded animate-ping opacity-10"
                  style={{ borderColor: color, border: `1px solid ${color}` }}
                />
                {verdict}
              </div>
            </div>

            {/* Key metrics row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
              <MetricCard label="DURATION" value={totalDays} color="#0088FF" />
              <MetricCard label="TOTAL EVENTS" value={String(totalEvents)} color="#00FF88" />
              <MetricCard
                label="ESCALATION EVENTS"
                value={String(escalationCount)}
                color={escalationCount > 0 ? "#ff7a17" : "#00FF88"}
              />
              <MetricCard
                label="CASUALTY INDICATORS"
                value={String(casualtyIndicators)}
                color={casualtyIndicators > 5 ? "#FF0044" : "#FFCC00"}
              />
            </div>

            {/* Timeline highlights */}
            {highlights.length > 0 && (
              <div className="mb-8">
                <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-3">
                  KEY EVENTS
                </p>
                <div className="space-y-2">
                  {highlights.map((h, i) => (
                    <div
                      key={`${h.step_number}-${i}`}
                      className="flex items-start gap-3 rounded border border-hairline bg-white/[0.02] px-4 py-3"
                    >
                      <div className="flex-shrink-0 text-center">
                        <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
                          STEP {h.step_number}
                        </p>
                        <p className="font-mono text-[11px] text-kn-info">{h.sim_time}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span
                            className="inline-block rounded-full px-2 py-0.5 font-mono text-[11px] tracking-caption-mono-sm border"
                            style={{
                              borderColor: significanceColor(h.detail.significance),
                              color: significanceColor(h.detail.significance),
                              backgroundColor: `${significanceColor(h.detail.significance)}11`,
                            }}
                          >
                            {h.detail.significance.toUpperCase()}
                          </span>
                          <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
                            {h.detail.event_type.replace(/_/g, " ").toUpperCase()}
                          </span>
                        </div>
                        <p className="font-mono text-xs text-body leading-relaxed truncate">
                          {h.detail.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap justify-center gap-3 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => router.push("/")}
                className="rounded-full border border-kn-info/30 bg-kn-info/5 px-5 py-2 font-mono text-[11px] tracking-caption-mono-sm text-kn-info hover:bg-kn-info/10 hover:border-kn-info/50 transition-all"
              >
                NEW SCENARIO
              </button>
              {onFork && (
                <button
                  type="button"
                  onClick={onFork}
                  className="rounded-pill border border-kn-warning/30 bg-kn-warning/5 px-5 py-2 font-mono text-[11px] tracking-caption-mono-sm text-kn-warning hover:bg-kn-warning/10 hover:border-kn-warning/50 transition-all"
                >
                  FORK &amp; REPLAY
                </button>
              )}
              <button
                type="button"
                onClick={handleDismiss}
                className="rounded-pill border border-hairline px-5 py-2 font-mono text-[11px] tracking-caption-mono-sm text-body hover:text-body hover:border-white/20 transition-all"
              >
                DISMISS
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded border border-hairline bg-white/[0.02] px-4 py-3 text-center">
      <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-1">{label}</p>
      <p
        className="font-mono text-lg md:text-xl font-normal"
        style={{ color, textShadow: `0 0 8px ${color}44` }}
      >
        {value}
      </p>
    </div>
  );
}

function significanceColor(sig: string): string {
  switch (sig) {
    case "critical":
      return "#FF0044";
    case "high":
      return "#ff7a17";
    case "medium":
      return "#FFCC00";
    default:
      return "#0088FF";
  }
}
