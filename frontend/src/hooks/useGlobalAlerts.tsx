"use client";

import { useEffect, useState } from "react";
import { getWebSocketUrl } from "@/lib/auth";

export type AlertSeverity = "info" | "warning" | "critical";

export interface GlobalAlert {
  type: string;
  scenario?: string;
  outcome?: string;
  severity?: AlertSeverity;
  message?: string;
}

export function useGlobalAlerts() {
  const [alerts, setAlerts] = useState<GlobalAlert[]>([]);

  useEffect(() => {
    const ws = new WebSocket(getWebSocketUrl("/ws/alerts"));

    ws.onmessage = (event) => {
      try {
        const alert = JSON.parse(event.data) as GlobalAlert;
        setAlerts((prev) => [alert, ...prev].slice(0, 50));
      } catch {
        // Ignore malformed messages.
      }
    };

    return () => ws.close();
  }, []);

  const latestAlert = alerts[0] ?? null;

  return { alerts, latestAlert };
}