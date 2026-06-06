"use client";

import { useEffect, useRef, useState } from "react";
import type {
  EventDetail,
  ForceMovementUpdate,
  GeoPoint,
  SimulationEvent,
  WSMessage,
} from "@/lib/types";

const MOVEMENT_TTL_MS = 3000;

function isGeoPoint(value: unknown): value is GeoPoint {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as GeoPoint).lat === "number" &&
    typeof (value as GeoPoint).lng === "number"
  );
}

function pickGeoPoint(...candidates: unknown[]): GeoPoint | null {
  for (const candidate of candidates) {
    if (isGeoPoint(candidate)) {
      return candidate;
    }
  }
  return null;
}

function samePoint(a: GeoPoint, b: GeoPoint): boolean {
  return Math.abs(a.lat - b.lat) < 0.0001 && Math.abs(a.lng - b.lng) < 0.0001;
}

function extractMovementFromEvent(
  event: EventDetail,
  stepNumber: number,
  lastByActor: Map<string, GeoPoint>,
): ForceMovementUpdate | null {
  if (event.event_type !== "movement") {
    return null;
  }

  const actorKey = event.actors.length > 0 ? event.actors.join(",") : "unknown";
  const to = pickGeoPoint(
    event.metadata?.to_location,
    event.details?.to_location,
    event.outcome?.to_location,
    event.location,
  );
  const from = pickGeoPoint(
    event.metadata?.from_location,
    event.details?.from_location,
    event.outcome?.from_location,
    lastByActor.get(actorKey),
  );

  if (to) {
    lastByActor.set(actorKey, to);
  } else if (event.location) {
    lastByActor.set(actorKey, event.location);
  }

  if (!from || !to || samePoint(from, to)) {
    return null;
  }

  return {
    id: `mv-${stepNumber}-${actorKey}-${from.lat.toFixed(3)}-${from.lng.toFixed(3)}-${to.lat.toFixed(3)}-${to.lng.toFixed(3)}`,
    from,
    to,
    description: event.description,
    createdAt: Date.now(),
  };
}

function extractMovementsFromStep(
  step: SimulationEvent,
  lastByActor: Map<string, GeoPoint>,
): ForceMovementUpdate[] {
  const movements: ForceMovementUpdate[] = [];

  for (const event of step.events || []) {
    const movement = extractMovementFromEvent(event, step.step_number, lastByActor);
    if (movement) {
      movements.push(movement);
    }
  }

  return movements;
}

export function useSimulationStream(messages: WSMessage[]) {
  const processedCountRef = useRef(0);
  const lastByActorRef = useRef(new Map<string, GeoPoint>());
  const expiryTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [movementUpdates, setMovementUpdates] = useState<ForceMovementUpdate[]>([]);

  useEffect(() => {
    const newMessages = messages.slice(processedCountRef.current);
    if (newMessages.length === 0) {
      return;
    }

    processedCountRef.current = messages.length;
    const discovered: ForceMovementUpdate[] = [];

    for (const message of newMessages) {
      if (message.type !== "simulation_event" || message.historical) {
        continue;
      }

      const step = message.data as SimulationEvent;
      discovered.push(...extractMovementsFromStep(step, lastByActorRef.current));
    }

    if (discovered.length === 0) {
      return;
    }

    setMovementUpdates((prev) => [...prev, ...discovered]);

    for (const movement of discovered) {
      const existingTimer = expiryTimersRef.current.get(movement.id);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      expiryTimersRef.current.set(
        movement.id,
        setTimeout(() => {
          setMovementUpdates((prev) => prev.filter((item) => item.id !== movement.id));
          expiryTimersRef.current.delete(movement.id);
        }, MOVEMENT_TTL_MS),
      );
    }
  }, [messages]);

  useEffect(() => {
    const timers = expiryTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  return { movementUpdates };
}