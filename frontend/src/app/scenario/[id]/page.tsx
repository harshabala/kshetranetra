"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useSimulation } from "@/hooks/useSimulation";
import { sendChatMessage } from "@/lib/api";
import EnrichmentLoader from "@/components/EnrichmentLoader";
import MissionBriefing from "@/components/MissionBriefing";
import TacticalMap from "@/components/TacticalMap";
import EventFeed from "@/components/EventFeed";
import ChatPanel from "@/components/ChatPanel";
import TimelineScrubber from "@/components/TimelineScrubber";
import StatusBadge from "@/components/StatusBadge";

export default function ScenarioPage() {
  const { id } = useParams<{ id: string }>();
  const { messages: wsMessages, send } = useWebSocket(id);
  const sim = useSimulation(wsMessages);
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);

  const visibleEvents = useMemo(() => {
    return sim.events
      .slice(0, sim.currentStep + 1)
      .flatMap((e) => e.events);
  }, [sim.events, sim.currentStep]);

  const currentSimTime = sim.events[sim.currentStep]?.sim_time || "\u2014";

  const handleChatSend = async (msg: string) => {
    setChatMessages((prev) => [...prev, { role: "user", content: msg }]);
    if (sim.runId) {
      const reply = await sendChatMessage(sim.runId, msg);
      setChatMessages((prev) => [...prev, { role: "assistant", content: reply.reply }]);
    }
  };

  if (sim.phase === "connecting" || sim.phase === "enriching") {
    return <EnrichmentLoader steps={sim.enrichmentSteps} />;
  }

  if (sim.phase === "briefing" && sim.briefing) {
    return (
      <MissionBriefing
        config={sim.briefing.config}
        worldState={sim.briefing.world_state}
        onStart={() => send({ type: "control", action: "start" })}
      />
    );
  }

  if (sim.phase === "error") {
    return (
      <div className="min-h-screen bg-kn-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-kn-hostile font-mono text-sm mb-2">SIMULATION ERROR</p>
          <p className="text-gray-400 text-sm">{sim.error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-kn-bg grid grid-cols-[1fr_320px] grid-rows-[1fr_auto]">
      <div className="flex flex-col border-r border-kn-card">
        <div className="flex items-center justify-between px-4 py-2 border-b border-kn-card">
          <div className="flex gap-2">
            <span className="text-kn-info font-mono text-[9px] border border-kn-info/30 px-2 py-0.5 rounded bg-kn-info/10">
              STRATEGIC
            </span>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={sim.phase} />
            <span className="text-kn-highlight font-mono text-xs">{currentSimTime}</span>
          </div>
        </div>

        <div className="flex-1">
          <TacticalMap events={visibleEvents} />
        </div>

        <div className="border-t border-kn-card">
          <EventFeed events={visibleEvents.slice(-5)} simTime={currentSimTime} />
        </div>
      </div>

      <ChatPanel
        messages={chatMessages}
        onSend={handleChatSend}
        disabled={sim.phase !== "simulating" && sim.phase !== "complete"}
      />

      <div className="col-span-2">
        <TimelineScrubber
          currentStep={sim.currentStep}
          totalSteps={sim.events.length}
          onStepChange={sim.setCurrentStep}
        />
      </div>
    </div>
  );
}
