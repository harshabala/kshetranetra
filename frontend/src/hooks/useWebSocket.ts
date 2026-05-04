"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WSMessage } from "@/lib/types";
import { AuthManager } from "@/lib/auth";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

export function useWebSocket(scenarioId: string | null) {
  const ws = useRef<WebSocket | null>(null);
  const [messages, setMessages] = useState<WSMessage[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!scenarioId) return;

    const token = AuthManager.getToken();
    if (!token) {
      console.error("No auth token for WebSocket connection");
      return;
    }

    const socket = new WebSocket(`${WS_URL}/ws/simulation/${scenarioId}?token=${encodeURIComponent(token)}`);
    ws.current = socket;

    socket.onopen = () => setIsConnected(true);
    socket.onclose = () => setIsConnected(false);
    socket.onmessage = (event) => {
      const msg = JSON.parse(event.data) as WSMessage;
      setMessages((prev) => [...prev, msg]);
    };

    return () => {
      socket.close();
    };
  }, [scenarioId]);

  const send = useCallback((data: Record<string, unknown>) => {
    ws.current?.send(JSON.stringify(data));
  }, []);

  return { messages, isConnected, send };
}
