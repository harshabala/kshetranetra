"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import SimulationDisclaimer from "@/components/legal/SimulationDisclaimer";
import { fetchSharedBriefing } from "@/lib/api";
import type { SharedBriefing } from "@/lib/types";

export default function SharedBriefingPage() {
  const { token } = useParams<{ token: string }>();
  const [briefing, setBriefing] = useState<SharedBriefing | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSharedBriefing(token)
      .then(setBriefing)
      .catch(() => setError("Briefing not found or link is invalid."));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen bg-kn-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-kn-hostile font-mono text-sm mb-2">ACCESS DENIED</p>
          <p className="text-body text-sm">{error}</p>
          <Link href="/" className="block mt-4 text-kn-info font-mono text-xs hover:underline">
            RETURN HOME
          </Link>
        </div>
      </div>
    );
  }

  if (!briefing) {
    return (
      <div className="min-h-screen bg-kn-bg flex items-center justify-center">
        <p className="text-kn-highlight font-mono text-xs tracking-[3px] animate-pulse">
          DECRYPTING BRIEFING...
        </p>
      </div>
    );
  }

  const outcomeEntries = briefing.outcome_summary
    ? Object.entries(briefing.outcome_summary)
    : [];

  return (
    <div className="min-h-screen bg-kn-bg text-body">
      {/* Header */}
      <div className="border-b border-hairline px-6 py-4">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center gap-4">
            <span className="rounded-full border border-kn-hostile/30 bg-kn-hostile/10 px-3 py-1 font-mono text-[11px] tracking-caption-mono-sm text-kn-hostile">
              CLASSIFIED BRIEFING
            </span>
            <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
              RUN #{briefing.run_number}
            </span>
          </div>
          <Link
            href="/"
            className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid hover:text-kn-info transition-colors"
          >
            KSHETRANETRA
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        <SimulationDisclaimer />

        {/* Scenario prompt */}
        <section>
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-kn-warning mb-3">
            SCENARIO
          </h2>
          <p className="font-mono text-sm text-body leading-relaxed">
            {briefing.scenario_prompt}
          </p>
          <div className="mt-3 flex gap-4 font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
            <span>STATUS: {briefing.scenario_status.toUpperCase()}</span>
            <span>RESOLUTION: {briefing.time_resolution.toUpperCase()}</span>
            <span>STARTED: {new Date(briefing.started_at).toLocaleDateString()}</span>
            {briefing.completed_at ? (
              <span>COMPLETED: {new Date(briefing.completed_at).toLocaleDateString()}</span>
            ) : null}
          </div>
        </section>

        {/* Outcome summary */}
        {outcomeEntries.length > 0 ? (
          <section>
            <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-kn-warning mb-3">
              OUTCOME SUMMARY
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {outcomeEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="rounded border border-hairline bg-kn-surface px-4 py-3"
                >
                  <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid mb-1">
                    {key.replace(/_/g, " ").toUpperCase()}
                  </p>
                  <p className="font-mono text-sm text-kn-highlight">
                    {String(value)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Event timeline */}
        <section>
          <h2 className="font-mono text-[11px] tracking-caption-mono-sm text-kn-warning mb-3">
            EVENT TIMELINE
          </h2>
          {briefing.events.length === 0 ? (
            <p className="font-mono text-xs text-body-mid">No events recorded.</p>
          ) : (
            <div className="space-y-3">
              {briefing.events.map((event) => (
                <div
                  key={event.id}
                  className="rounded border border-hairline bg-kn-surface px-4 py-3"
                >
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-mono text-[11px] tracking-caption-mono-sm text-kn-info">
                      {event.sim_time}
                    </span>
                    <span className="rounded-full border border-kn-warning/30 bg-kn-warning/10 px-2 py-0.5 font-mono text-[11px] tracking-caption-mono-sm text-kn-warning">
                      {event.event_type.toUpperCase()}
                    </span>
                    <span className="font-mono text-[11px] text-body-mid">
                      STEP {event.step_number}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-body leading-relaxed">
                    {event.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <div className="border-t border-hairline pt-6 space-y-4">
          <SimulationDisclaimer />
          <p className="text-center font-mono text-[11px] tracking-caption-mono-sm text-body-mid">
            GENERATED BY KSHETRANETRA SIMULATION PLATFORM
          </p>
        </div>
      </div>
    </div>
  );
}
