'use client';

import { useState } from "react";
import CountryProfileCard from "@/components/CountryProfileCard";
import { Button, Card, Eyebrow, SectionHeader } from "@/components/ui";
import type { ScenarioConfig, WorldState } from "@/lib/types";
import type { SimulationRunProfile } from "@/lib/types";

interface Props {
  config: ScenarioConfig;
  worldState: WorldState;
  onStart: (profile: SimulationRunProfile) => void;
}

export default function MissionBriefing({ config, worldState, onStart }: Props) {
  const actorCount = worldState.actors.length;
  const forceCount = worldState.actors.reduce((sum, actor) => sum + actor.forces.length, 0);
  const threatLevel = Math.min(96, 38 + actorCount * 12 + Math.round(forceCount / 2));
  const [tempo, setTempo] = useState<SimulationRunProfile["tempo"]>("balanced");
  const [intensity, setIntensity] = useState<SimulationRunProfile["intensity"]>("balanced");

  const tempoOptions: { value: SimulationRunProfile["tempo"]; label: string; hint: string }[] = [
    { value: "fast", label: "Fast", hint: "Compressed tempo" },
    { value: "balanced", label: "Balanced", hint: "Standard pacing" },
    { value: "deliberate", label: "Deliberate", hint: "Methodical pacing" },
  ];
  const intensityOptions: { value: SimulationRunProfile["intensity"]; label: string; hint: string }[] = [
    { value: "low", label: "Low", hint: "Contained probes" },
    { value: "balanced", label: "Balanced", hint: "Mixed pressure" },
    { value: "high", label: "High", hint: "Sharp escalation" },
  ];

  return (
    <div className="min-h-screen bg-canvas px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader
            eyebrow="Mission briefing"
            title="Operational theater is ready for execution"
            subtitle="Actors, theaters, trigger conditions, and baseline force posture have been resolved. Review the theater package before launching the simulation run."
            titleClassName="font-sans text-display-sm md:text-display-md font-normal tracking-display-sm text-ink"
            subtitleClassName="font-sans text-body-sm text-body mt-3 max-w-3xl"
            eyebrowClassName="mb-3 text-accent-sunset"
          />
          <Card padding="lg">
            <Eyebrow className="text-caption-mono-sm text-accent-sunset">Threat index</Eyebrow>
            <div className="mt-3 flex items-end gap-3">
              <span className="font-sans text-display-md font-normal text-accent-sunset-soft">{threatLevel}</span>
              <span className="pb-1 font-mono text-caption-mono-sm tracking-caption-mono-sm text-body-mid">/ 100</span>
            </div>
          </Card>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <Card padding="xl">
              <div className="flex items-center justify-between border-b border-hairline pb-4">
                <div>
                  <Eyebrow className="text-caption-mono-sm text-accent-sunset">Force summary</Eyebrow>
                  <p className="mt-2 text-body-sm text-body-mid">Relative force posture by actor and theater role.</p>
                </div>
                <div className="rounded-pill border border-accent-breeze/20 bg-accent-breeze/10 px-3 py-1 font-mono text-caption-mono-sm tracking-caption-mono-sm text-accent-breeze">
                  {forceCount} systems
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {worldState.actors.map((actor) => (
                  <CountryProfileCard key={actor.country.iso_code} isoCode={actor.country.iso_code} role={actor.role} />
                ))}
              </div>
            </Card>

            <Card padding="xl">
              <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div>
                  <Eyebrow className="text-caption-mono-sm text-accent-sunset">Trigger event</Eyebrow>
                  <p className="mt-3 text-body-lg leading-8 text-ink">{config.trigger_event}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Card padding="md" className="bg-canvas-soft">
                    <Eyebrow className="text-caption-mono-sm text-body-mid">Conflict type</Eyebrow>
                    <p className="mt-3 text-body-md text-accent-sunset">{config.conflict_type.replace(/_/g, " ")}</p>
                  </Card>
                  <Card padding="md" className="bg-canvas-soft">
                    <Eyebrow className="text-caption-mono-sm text-body-mid">Time resolution</Eyebrow>
                    <p className="mt-3 text-body-md text-accent-twilight">{config.time_resolution.toUpperCase()}</p>
                  </Card>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <Card padding="xl">
              <Eyebrow className="text-caption-mono-sm text-accent-twilight">Primary theaters</Eyebrow>
              <div className="mt-5 space-y-3">
                {config.geographic_scope.primary_theaters.map((theater, index) => (
                  <Card key={theater} padding="md" className="flex items-center justify-between bg-canvas-soft">
                    <div>
                      <Eyebrow className="text-caption-mono-sm text-body-mid">Sector {index + 1}</Eyebrow>
                      <p className="mt-2 text-body-md text-ink">{theater.replace(/_/g, " ")}</p>
                    </div>
                    <span className="rounded-pill border border-accent-twilight/20 bg-accent-twilight/10 px-2.5 py-1 font-mono text-caption-mono-sm tracking-caption-mono-sm text-accent-twilight">
                      Active
                    </span>
                  </Card>
                ))}
              </div>
            </Card>

            <Card padding="xl">
              <Eyebrow className="text-caption-mono-sm text-accent-breeze">Strategic context</Eyebrow>
              <p className="mt-4 text-body-sm leading-7 text-body">{worldState.recent_context}</p>

              <Card padding="md" className="mt-5 border-accent-sunset-soft/20 bg-accent-sunset/5">
                <Eyebrow className="text-caption-mono-sm text-accent-sunset-soft">Region</Eyebrow>
                <p className="mt-2 text-body-lg text-accent-sunset-soft">{config.geographic_scope.region}</p>
              </Card>

              <div className="mt-4 space-y-3">
                {config.implied_alliances.map((alliance, index) => (
                  <Card key={`${alliance.type}-${index}`} padding="md" className="bg-canvas-soft">
                    <Eyebrow className="text-caption-mono-sm text-body-mid">{alliance.type}</Eyebrow>
                    <p className="mt-2 text-body-sm text-body">{alliance.countries.join(" / ")}</p>
                  </Card>
                ))}
              </div>
            </Card>

            <Card padding="xl">
              <div className="flex items-center justify-between">
                <div>
                  <Eyebrow className="text-caption-mono-sm text-accent-sunset">Simulation profile</Eyebrow>
                  <p className="mt-2 text-body-sm text-body-mid">Tune tempo and intensity before starting the run.</p>
                </div>
                <div className="rounded-pill border border-accent-twilight/20 bg-accent-twilight/10 px-3 py-1 font-mono text-caption-mono-sm tracking-caption-mono-sm text-accent-twilight">
                  Operator control
                </div>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                <Card padding="md" className="bg-canvas-soft">
                  <Eyebrow className="text-caption-mono-sm text-body-mid">Tempo</Eyebrow>
                  <div className="mt-3 grid gap-2">
                    {tempoOptions.map((option) => {
                      const active = tempo === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setTempo(option.value)}
                          className={`w-full rounded-sm border px-4 py-3 text-left transition-colors ${active ? "border-accent-twilight/40 bg-accent-twilight/10 text-accent-twilight" : "border-hairline bg-canvas text-body hover:border-accent-twilight/20"}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-caption-mono-sm tracking-caption-mono-sm">{option.label}</span>
                            <span className="text-caption-mono-sm text-body-mid">{option.hint}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Card>

                <Card padding="md" className="bg-canvas-soft">
                  <Eyebrow className="text-caption-mono-sm text-body-mid">Intensity</Eyebrow>
                  <div className="mt-3 grid gap-2">
                    {intensityOptions.map((option) => {
                      const active = intensity === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setIntensity(option.value)}
                          className={`w-full rounded-sm border px-4 py-3 text-left transition-colors ${active ? "border-accent-sunset/40 bg-accent-sunset/10 text-accent-sunset" : "border-hairline bg-canvas text-body hover:border-accent-sunset/20"}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-caption-mono-sm tracking-caption-mono-sm">{option.label}</span>
                            <span className="text-caption-mono-sm text-body-mid">{option.hint}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Card>
              </div>
            </Card>

            <Button
              type="button"
              onClick={() => onStart({ tempo, intensity })}
              className="w-full py-4 text-button-md uppercase tracking-caption-mono-sm"
            >
              Execute simulation
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}