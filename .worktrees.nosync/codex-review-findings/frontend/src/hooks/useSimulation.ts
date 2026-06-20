"use client";

import { useMemo, useState } from "react";
import type { SimulationEvent, WSMessage, WorldState, ScenarioConfig } from "@/lib/types";

type Phase = "connecting" | "enriching" | "briefing" | "simulating" | "complete" | "error";

export function useSimulation(messages: WSMessage[]) {
  const [currentStep, setCurrentStep] = useState(0);

  const state = useMemo(() => {
    let phase: Phase = "connecting";
    const enrichmentSteps: { step: string; detail: string }[] = [];
    let briefing: { config: ScenarioConfig; world_state: WorldState } | null = null;
    const events: SimulationEvent[] = [];
    let error: string | null = null;
    let runId: string | null = null;

    for (const msg of messages) {
      switch (msg.type) {
        case "enrichment_step":
          phase = "enriching";
          enrichmentSteps.push({ step: msg.step as string, detail: msg.detail as string });
          break;
        case "enrichment_complete":
          break;
        case "briefing":
          phase = "briefing";
          briefing = msg.data as { config: ScenarioConfig; world_state: WorldState };
          break;
        case "simulation_event":
          phase = "simulating";
          events.push(msg.data as SimulationEvent);
          break;
        case "simulation_complete":
          phase = "complete";
          runId = msg.run_id as string;
          break;
        case "error":
          phase = "error";
          error = msg.message as string;
          break;
      }
    }

    return { phase, enrichmentSteps, briefing, events, error, runId };
  }, [messages]);

  return { ...state, currentStep, setCurrentStep };
}
