"use client";

import { useEffect, useState } from "react";
import { AuthManager, AUTH_CHANGE_EVENT, getWebSocketUrl } from "@/lib/auth";
import { log } from "@/lib/logger";

export type AlertSeverity = "info" | "warning" | "critical";

export interface GlobalAlert {
  type: string;
  scenario?: string;
  outcome?: string;
  severity?: AlertSeverity;
  message?: string;
  session_id?: string;
  title?: string;
}

export function useGlobalAlerts() {
  const [alerts, setAlerts] = useState<GlobalAlert[]>([]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let cancelled = false;

    const connect = () => {
      const token = AuthManager.getToken();
      if (!token) {
        return;
      }

      ws = new WebSocket(getWebSocketUrl("/ws/alerts", token));

      ws.onopen = () => log.info("alerts-ws", "connected");
      ws.onclose = () => log.info("alerts-ws", "disconnected");
      ws.onerror = (e) => log.error("alerts-ws", "WebSocket error", { event: String(e) });

      ws.onmessage = (event) => {
        try {
          const alert = JSON.parse(event.data) as GlobalAlert;
          setAlerts((prev) => [alert, ...prev].slice(0, 50));
        } catch {
          // Ignore malformed messages.
        }
      };
    };

    connect();

    const onAuthChange = () => {
      if (cancelled) return;
      ws?.close();
      ws = null;
      setAlerts([]);
      connect();
    };

    window.addEventListener(AUTH_CHANGE_EVENT, onAuthChange);

    return () => {
      cancelled = true;
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
      ws?.close();
    };
  }, []);

  const latestAlert = alerts[0] ?? null;

  return { alerts, latestAlert };
}