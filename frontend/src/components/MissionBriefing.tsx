import type { ScenarioConfig, WorldState } from "@/lib/types";

interface Props {
  config: ScenarioConfig;
  worldState: WorldState;
  onStart: () => void;
}

export default function MissionBriefing({ config, worldState, onStart }: Props) {
  return (
    <div className="min-h-screen bg-kn-bg p-8 flex flex-col items-center justify-center">
      <p className="font-mono text-[10px] tracking-[3px] text-kn-hostile mb-6">MISSION BRIEFING</p>

      <div className="w-full max-w-4xl grid grid-cols-2 gap-4 mb-8">
        <div className="bg-kn-card border border-kn-hostile/20 rounded-lg p-4">
          <h3 className="text-kn-hostile font-mono text-xs tracking-wider mb-3">FORCES</h3>
          {worldState.actors.map((actor) => (
            <div key={actor.country.iso_code} className="mb-2">
              <span className="text-white text-sm font-semibold">{actor.country.name}</span>
              <span className="text-gray-500 text-xs ml-2">({actor.role})</span>
              <span className="text-gray-600 text-xs ml-2">{actor.forces.length} systems</span>
            </div>
          ))}
        </div>

        <div className="bg-kn-card border border-kn-info/20 rounded-lg p-4">
          <h3 className="text-kn-info font-mono text-xs tracking-wider mb-3">THEATERS</h3>
          {config.geographic_scope.primary_theaters.map((t) => (
            <p key={t} className="text-gray-300 text-sm mb-1">{t.replace(/_/g, " ")}</p>
          ))}
        </div>

        <div className="bg-kn-card border border-kn-warning/20 rounded-lg p-4 col-span-2">
          <h3 className="text-kn-warning font-mono text-xs tracking-wider mb-2">TRIGGER EVENT</h3>
          <p className="text-gray-300 text-sm">{config.trigger_event}</p>
        </div>
      </div>

      <button
        onClick={onStart}
        className="bg-kn-friendly/10 border border-kn-friendly/40 text-kn-friendly font-mono text-sm tracking-wider px-8 py-3 rounded-lg hud-glow-green hover:bg-kn-friendly/20 transition"
      >
        EXECUTE SIMULATION
      </button>
    </div>
  );
}
