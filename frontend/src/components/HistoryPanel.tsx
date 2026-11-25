"use client";

import { useEffect, useState } from "react";
import { getScenarioHistory } from "@/lib/api";
import type { ChangeLogEntry } from "@/lib/types";

const CHANGE_TYPE_CONFIG: Record<string, { icon: string; color: string }> = {
  created: { icon: "+", color: "text-accent-breeze" },
  config_updated: { icon: "~", color: "text-accent-sunset-soft" },
  enrichment_run: { icon: "#", color: "text-accent-breeze" },
  simulation_started: { icon: ">", color: "text-accent-breeze" },
  simulation_completed: { icon: "*", color: "text-emerald-400" },
  forked: { icon: "Y", color: "text-purple-400" },
  cloned: { icon: "=", color: "text-indigo-400" },
  deleted_run: { icon: "X", color: "text-hostile" },
  annotation_added: { icon: "@", color: "text-accent-sunset-soft" },
  note_added: { icon: "!", color: "text-accent-sunset" },
};

function getConfig(changeType: string) {
  return CHANGE_TYPE_CONFIG[changeType] || { icon: "?", color: "text-body" };
}

function relativeTime(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = now - then;

  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return `${Math.floor(diff / 86_400_000)}d ago`;
}

interface HistoryPanelProps {
  scenarioId: string;
  onClose: () => void;
}

export default function HistoryPanel({ scenarioId, onClose }: HistoryPanelProps) {
  const [entries, setEntries] = useState<ChangeLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getScenarioHistory(scenarioId)
      .then((data: any[]) => {
        if (!cancelled) setEntries(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load history");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scenarioId]);

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-end bg-canvas-soft/60 backdrop-blur-sm">
      {/* Backdrop click to close */}
      <div
        className="flex-1"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClose();
          }
        }}
        role="button"
        tabIndex={0}
        aria-label="Close history panel"
      />

      {/* Panel */}
      <div className="w-full max-w-md bg-kn-bg border-l border-hairline flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-hairline shrink-0">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-kn-warning/30 bg-kn-warning/10 px-2 py-0.5 text-kn-warning font-mono text-[11px] tracking-caption-mono-sm">
              HISTORY
            </span>
            <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
              {entries.length} {entries.length === 1 ? "entry" : "entries"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-hairline px-2 py-1 font-mono text-[11px] tracking-caption-mono-sm text-body hover:text-body hover:border-white/20 transition"
          >
            CLOSE
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 scrollbar-hide">
          {loading ? (
            <p className="text-center text-kn-highlight font-mono text-xs tracking-[3px] animate-pulse py-12">
              LOADING HISTORY...
            </p>
          ) : error ? (
            <p className="text-center text-kn-hostile font-mono text-xs py-12">{error}</p>
          ) : entries.length === 0 ? (
            <p className="text-center text-body-mid font-mono text-xs tracking-caption-mono-sm py-12">
              NO HISTORY RECORDED
            </p>
          ) : (
            <div className="relative">
              {/* Vertical timeline line */}
              <div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/10" />

              <div className="space-y-1">
                {entries.map((entry) => {
                  const cfg = getConfig(entry.change_type);
                  return (
                    <div
                      key={entry.id}
                      className="relative flex items-start gap-3 py-2 pl-1 group"
                    >
                      {/* Icon node */}
                      <div
                        className={`relative z-10 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-sm border border-hairline bg-kn-surface font-mono text-[11px] font-normal ${cfg.color}`}
                      >
                        {cfg.icon}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-[11px] tracking-caption-mono-sm uppercase ${cfg.color}`}>
                            {entry.change_type.replace(/_/g, " ")}
                          </span>
                          <span className="font-mono text-[11px] text-body-mid">
                            {relativeTime(entry.created_at)}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-body mt-0.5 leading-relaxed truncate">
                          {entry.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
