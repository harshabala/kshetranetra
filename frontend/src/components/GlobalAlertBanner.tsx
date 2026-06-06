"use client";

import { useEffect, useRef, useState } from "react";
import {
  useGlobalAlerts,
  type AlertSeverity,
  type GlobalAlert,
} from "@/hooks/useGlobalAlerts";

const SEVERITY_STYLES: Record<
  AlertSeverity,
  { border: string; bg: string; text: string; label: string }
> = {
  info: {
    border: "border-cyan-500/50",
    bg: "bg-cyan-950/90",
    text: "text-cyan-300",
    label: "text-cyan-400",
  },
  warning: {
    border: "border-amber-500/50",
    bg: "bg-amber-950/90",
    text: "text-amber-300",
    label: "text-amber-400",
  },
  critical: {
    border: "border-red-500/50",
    bg: "bg-red-950/90",
    text: "text-red-300",
    label: "text-red-400",
  },
};

function formatAlertMessage(alert: GlobalAlert): string {
  if (alert.type === "simulation_complete") {
    const scenario = alert.scenario ?? "Unknown scenario";
    const outcome = alert.outcome ?? "completed";
    return `Simulation complete: ${scenario} — ${outcome}`;
  }
  return alert.message ?? alert.type;
}

export default function GlobalAlertBanner() {
  const { latestAlert } = useGlobalAlerts();
  const [visible, setVisible] = useState(false);
  const [displayAlert, setDisplayAlert] = useState<GlobalAlert | null>(null);
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!latestAlert) return;

    setDisplayAlert(latestAlert);
    setVisible(true);

    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
    }

    dismissTimer.current = setTimeout(() => {
      setVisible(false);
    }, 5000);

    return () => {
      if (dismissTimer.current) {
        clearTimeout(dismissTimer.current);
      }
    };
  }, [latestAlert]);

  if (!displayAlert) return null;

  const severity = displayAlert.severity ?? "info";
  const styles = SEVERITY_STYLES[severity] ?? SEVERITY_STYLES.info;

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-sm transition-transform duration-300 ease-out ${styles.border} ${styles.bg} ${
        visible ? "translate-y-0" : "-translate-y-full"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div
            className={`font-mono text-[10px] font-bold uppercase tracking-[0.22em] ${styles.label}`}
          >
            {displayAlert.type.replace(/_/g, " ")}
          </div>
          <p className={`mt-1 font-mono text-[11px] leading-relaxed ${styles.text}`}>
            {formatAlertMessage(displayAlert)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setVisible(false)}
          className={`shrink-0 font-mono text-lg leading-none ${styles.text} opacity-70 transition-opacity hover:opacity-100`}
          aria-label="Dismiss alert"
        >
          ×
        </button>
      </div>
    </div>
  );
}