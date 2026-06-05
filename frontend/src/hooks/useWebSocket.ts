"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WSMessage } from "@/lib/types";
import { AuthManager } from "@/lib/auth";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
const MAX_RECONNECT_ATTEMPTS = 8;
const BASE_RECONNECT_MS = 1000;

export function useWebSocket(scenarioId: string | null) {
  const ws = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attempts = useRef(0);
  const [messages, setMessages] = useState<WSMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  const connect = useCallback(() => {
    if (!scenarioId) return;

    const token = AuthManager.getToken();
    if (!token) {
      console.error("No auth token for WebSocket connection");
      return;
    }

    if (ws.current?.readyState === WebSocket.OPEN || ws.current?.readyState === WebSocket.CONNECTING) {
      return;
    }

    const socket = new WebSocket(
      `${WS_URL}/ws/simulation/${scenarioId}?token=${encodeURIComponent(token)}`
    );
    ws.current = socket;

    socket.onopen = () => {
      setIsConnected(true);
      setReconnecting(false);
      attempts.current = 0;
    };

    socket.onclose = () => {
      setIsConnected(false);
      if (attempts.current < MAX_RECONNECT_ATTEMPTS) {
        setReconnecting(true);
        const delay = Math.min(BASE_RECONNECT_MS * 2 ** attempts.current, 30000);
        attempts.current += 1;
        reconnectTimer.current = setTimeout(connect, delay);
      }
    };

    socket.onerror = () => {
      socket.close();
    };

    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data) as WSMessage;
      setMessages((prev) => [...prev, msg]);
    };
  }, [scenarioId]);

  useEffect(() => {
    setMessages([]);
    attempts.current = 0;
    connect();

    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      ws.current?.close();
      ws.current = null;
    };
  }, [connect]);

  const send = useCallback((data: Record<string, unknown>) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(data));
    }
  }, []);

  return { messages, isConnected, reconnecting, send };
}