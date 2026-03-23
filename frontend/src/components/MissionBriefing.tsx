import { useState } from "react";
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
    { value: "fast", label: "FAST", hint: "Compressed tempo" },
    { value: "balanced", label: "BALANCED", hint: "Standard pacing" },
    { value: "deliberate", label: "DELIBERATE", hint: "Methodical pacing" },
  ];
  const intensityOptions: { value: SimulationRunProfile["intensity"]; label: string; hint: string }[] = [
    { value: "low", label: "LOW", hint: "Contained probes" },
    { value: "balanced", label: "BALANCED", hint: "Mixed pressure" },
    { value: "high", label: "HIGH", hint: "Sharp escalation" },
  ];

  return (
    <div className="hud-shell scanlines min-h-screen bg-kn-bg px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="hud-kicker text-kn-hostile">Mission Briefing</p>
            <h1 className="mt-4 text-3xl font-semibold text-white md:text-5xl">Operational theater is ready for execution</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-400">
              Actors, theaters, trigger conditions, and baseline force posture have been resolved. Review the theater package before launching the simulation run.
            </p>
          </div>
          <div className="hud-panel rounded-[26px] px-6 py-4">
            <p className="hud-kicker text-kn-warning">Threat Index</p>
            <div className="mt-3 flex items-end gap-3">
              <span className="text-5xl font-semibold text-kn-highlight">{threatLevel}</span>
              <span className="pb-1 font-mono text-xs tracking-[0.26em] text-gray-500">/ 100</span>
            </div>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <section className="hud-panel rounded-[28px] p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="hud-kicker text-kn-hostile">Force Summary</p>
                  <p className="mt-2 text-sm text-gray-500">Relative force posture by actor and theater role.</p>
                </div>
                <div className="rounded-full border border-kn-friendly/20 bg-kn-friendly/10 px-3 py-1 text-[10px] font-mono tracking-[0.24em] text-kn-friendly">
                  {forceCount} SYSTEMS
                </div>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {worldState.actors.map((actor) => (
                  <div key={actor.country.iso_code} className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-white">{actor.country.name}</p>
                        <p className="mt-1 font-mono text-[10px] tracking-[0.24em] text-gray-500">{actor.country.iso_code} / {actor.role.toUpperCase()}</p>
                      </div>
                      <div className="rounded-full border border-kn-info/20 bg-kn-info/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.22em] text-kn-info">
                        {actor.forces.length} SYSTEMS
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3">
                        <p className="font-mono text-[10px] tracking-[0.18em] text-gray-500">GDP</p>
                        <p className="mt-2 text-sm text-white">${Math.round((actor.country.gdp_usd || 0) / 1_000_000_000)}B</p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3">
                        <p className="font-mono text-[10px] tracking-[0.18em] text-gray-500">DEFENSE</p>
                        <p className="mt-2 text-sm text-white">${Math.round((actor.country.defense_budget_usd || 0) / 1_000_000_000)}B</p>
                      </div>
                      <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3">
                        <p className="font-mono text-[10px] tracking-[0.18em] text-gray-500">POP</p>
                        <p className="mt-2 text-sm text-white">{Math.round((actor.country.population || 0) / 1_000_000)}M</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {actor.forces.slice(0, 5).map((force) => (
                        <span
                          key={`${actor.country.iso_code}-${force.equipment_name}`}
                          className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-mono tracking-[0.16em] text-gray-300"
                        >
                          {force.equipment_name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="hud-panel rounded-[28px] p-6">
              <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div>
                  <p className="hud-kicker text-kn-warning">Trigger Event</p>
                  <p className="mt-3 text-lg leading-8 text-gray-100">{config.trigger_event}</p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-mono text-[10px] tracking-[0.24em] text-gray-500">CONFLICT TYPE</p>
                    <p className="mt-3 text-base text-kn-warning">{config.conflict_type.replace(/_/g, " ")}</p>
                  </div>
                  <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <p className="font-mono text-[10px] tracking-[0.24em] text-gray-500">TIME RESOLUTION</p>
                    <p className="mt-3 text-base text-kn-info">{config.time_resolution.toUpperCase()}</p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-5">
            <section className="hud-panel rounded-[28px] p-6">
              <p className="hud-kicker text-kn-info">Primary Theaters</p>
              <div className="mt-5 space-y-3">
                {config.geographic_scope.primary_theaters.map((theater, index) => (
                  <div key={theater} className="flex items-center justify-between rounded-[22px] border border-white/10 bg-white/[0.03] px-4 py-4">
                    <div>
                      <p className="font-mono text-[10px] tracking-[0.24em] text-gray-500">SECTOR {index + 1}</p>
                      <p className="mt-2 text-base text-white">{theater.replace(/_/g, " ")}</p>
                    </div>
                    <span className="rounded-full border border-kn-info/20 bg-kn-info/10 px-2.5 py-1 font-mono text-[10px] tracking-[0.22em] text-kn-info">
                      ACTIVE
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="hud-panel rounded-[28px] p-6">
              <p className="hud-kicker text-kn-friendly">Strategic Context</p>
              <p className="mt-4 text-sm leading-7 text-gray-400">{worldState.recent_context}</p>

              <div className="mt-5 rounded-[22px] border border-kn-highlight/20 bg-kn-highlight/5 p-4">
                <p className="font-mono text-[10px] tracking-[0.24em] text-kn-highlight">REGION</p>
                <p className="mt-2 text-lg text-kn-highlight">{config.geographic_scope.region}</p>
              </div>

              <div className="mt-4 space-y-3">
                {config.implied_alliances.map((alliance, index) => (
                  <div key={`${alliance.type}-${index}`} className="rounded-[20px] border border-white/10 bg-white/[0.03] px-4 py-3">
                    <p className="font-mono text-[10px] tracking-[0.24em] text-gray-500">{alliance.type.toUpperCase()}</p>
                    <p className="mt-2 text-sm text-gray-200">{alliance.countries.join(" / ")}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="hud-panel rounded-[28px] p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="hud-kicker text-kn-warning">Simulation Profile</p>
                  <p className="mt-2 text-sm text-gray-500">Tune tempo and intensity before starting the run.</p>
                </div>
                <div className="rounded-full border border-kn-info/20 bg-kn-info/10 px-3 py-1 font-mono text-[10px] tracking-[0.22em] text-kn-info">
                  OPERATOR CONTROL
                </div>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                  <p className="font-mono text-[10px] tracking-[0.24em] text-gray-500">TEMPO</p>
                  <div className="mt-3 grid gap-2">
                    {tempoOptions.map((option) => {
                      const active = tempo === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setTempo(option.value)}
                          className={`rounded-[18px] border px-4 py-3 text-left transition ${
                            active
                              ? "border-kn-info/40 bg-kn-info/10 text-kn-info"
                              : "border-white/10 bg-black/20 text-gray-300 hover:border-kn-info/20"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-[10px] tracking-[0.24em]">{option.label}</span>
                            <span className="text-[10px] text-gray-500">{option.hint}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                  <p className="font-mono text-[10px] tracking-[0.24em] text-gray-500">INTENSITY</p>
                  <div className="mt-3 grid gap-2">
                    {intensityOptions.map((option) => {
                      const active = intensity === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setIntensity(option.value)}
                          className={`rounded-[18px] border px-4 py-3 text-left transition ${
                            active
                              ? "border-kn-warning/40 bg-kn-warning/10 text-kn-warning"
                              : "border-white/10 bg-black/20 text-gray-300 hover:border-kn-warning/20"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span className="font-mono text-[10px] tracking-[0.24em]">{option.label}</span>
                            <span className="text-[10px] text-gray-500">{option.hint}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            <button
              onClick={() => onStart({ tempo, intensity })}
              className="w-full rounded-[28px] border border-kn-friendly/40 bg-gradient-to-r from-kn-friendly/10 to-kn-info/10 px-8 py-5 text-sm font-mono tracking-[0.3em] text-kn-friendly transition hover:from-kn-friendly/20 hover:to-kn-info/20 hud-glow-green"
            >
              EXECUTE SIMULATION
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
