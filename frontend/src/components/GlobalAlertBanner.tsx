"use client";

import { useEffect, useRef, useState } from "react";
import {
  useGlobalAlerts,
  type AlertSeverity,
  type GlobalAlert,
} from "@/hooks/useGlobalAlerts";
import { Button, Eyebrow } from "@/components/ui";

const SEVERITY_STYLES: Record<
  AlertSeverity,
  { border: string; bg: string; text: string; label: string }
> = {
  info: {
    border: "border-hairline border-b-accent-breeze/40",
    bg: "bg-canvas-card/95",
    text: "text-body",
    label: "text-accent-breeze",
  },
  warning: {
    border: "border-hairline border-b-accent-sunset/40",
    bg: "bg-canvas-card/95",
    text: "text-body",
    label: "text-accent-sunset",
  },
  critical: {
    border: "border-hairline border-b-hostile/40",
    bg: "bg-canvas-card/95",
    text: "text-body",
    label: "text-hostile",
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
      className={`fixed left-0 right-0 top-0 z-50 border-b backdrop-blur-sm transition-transform duration-300 ease-out ${styles.border} ${styles.bg} ${visible ? "translate-y-0" : "-translate-y-full"}`}
      role="status"
      aria-live="polite"
    >
      <div className="mx-auto flex max-w-5xl items-start justify-between gap-4 px-4 py-3">
        <div className="min-w-0 flex-1">
          <Eyebrow className={`text-caption-mono-sm ${styles.label}`}>
            {displayAlert.type.replace(/_/g, " ")}
          </Eyebrow>
          <p className={`mt-1 text-body-sm leading-relaxed ${styles.text}`}>
            {formatAlertMessage(displayAlert)}
          </p>
        </div>
        <Button
          type="button"
          variant="outline-sm"
          onClick={() => setVisible(false)}
          className={`shrink-0 min-w-0 px-2 py-1 text-body-lg leading-none ${styles.label}`}
          aria-label="Dismiss alert"
        >
          ×
        </Button>
      </div>
    </div>
  );
}