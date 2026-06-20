interface EnrichmentStep {
  step: string;
  detail: string;
}

const systemChannels = [
  "SIGINT INGEST",
  "FORCE RESOLUTION",
  "ALLIANCE GRAPH",
  "TERRAIN ANALYSIS",
  "THREAT MODEL",
];

export default function EnrichmentLoader({ steps }: { steps: EnrichmentStep[] }) {
  const progress = Math.min(steps.length * 18, 92);

  return (
    <div className="hud-shell scanlines min-h-screen overflow-hidden bg-kn-bg px-6 py-8">
      <div className="absolute inset-0 opacity-60">
        <div className="absolute left-[10%] top-[14%] h-72 w-72 rounded-full bg-kn-info/10 blur-3xl" />
        <div className="absolute bottom-[8%] right-[14%] h-80 w-80 rounded-full bg-kn-friendly/10 blur-3xl" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="hud-panel hud-noise rounded-[32px] p-8">
          <p className="hud-kicker text-kn-highlight">System Boot</p>
          <h1 className="mt-4 text-3xl font-semibold text-white md:text-5xl">Initializing theater stack</h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-gray-400">
            The platform is parsing intent, assembling force posture, loading geography, and compiling a mission-grade briefing.
          </p>

          <div className="mt-8 grid grid-cols-5 gap-2">
            {systemChannels.map((channel, index) => (
              <div key={channel} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className={`mb-3 h-1 rounded-full ${index < steps.length ? "bg-kn-friendly" : "bg-white/10"}`} />
                <p className="font-mono text-[10px] tracking-[0.22em] text-gray-500">{channel}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="hud-panel relative rounded-[32px] p-8">
          <div className="absolute right-8 top-8 h-32 w-32 hud-reticle animate-kn-drift">
            <div className="absolute inset-[18%] rounded-full border border-kn-info/25" />
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-kn-highlight/40 to-transparent" />
            <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-kn-highlight/40 to-transparent" />
          </div>

          <div className="flex items-start justify-between gap-6 border-b border-white/10 pb-5">
            <div>
              <p className="hud-kicker text-kn-info/80">Enrichment Sequence</p>
              <p className="mt-2 text-sm text-gray-500">Sequential validation across intelligence, terrain, and force models.</p>
            </div>
            <div className="rounded-full border border-kn-warning/20 bg-kn-warning/10 px-3 py-1 text-[10px] font-mono tracking-[0.28em] text-kn-warning">
              RUNNING
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {steps.map((step, index) => (
              <div key={`${step.step}-${index}`} className="flex items-start gap-4 rounded-[20px] border border-white/8 bg-white/[0.03] px-4 py-4">
                <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-kn-friendly/30 bg-kn-friendly/10 font-mono text-xs text-kn-friendly">
                  ✓
                </div>
                <div>
                  <p className="font-mono text-[10px] tracking-[0.26em] text-gray-500">{step.step.replace(/_/g, " ")}</p>
                  <p className="mt-2 text-sm text-gray-200">{step.detail}</p>
                </div>
              </div>
            ))}

            <div className="relative overflow-hidden rounded-[20px] border border-kn-highlight/20 bg-kn-highlight/5 px-4 py-4">
              <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-kn-highlight/10 to-transparent" />
              <div className="absolute inset-y-0 left-0 w-20 animate-kn-sweep bg-gradient-to-r from-transparent via-white/10 to-transparent" />
              <div className="relative flex items-center gap-4">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-kn-highlight/30 bg-kn-highlight/10 font-mono text-xs text-kn-highlight animate-kn-pulse">
                  ◐
                </div>
                <div>
                  <p className="font-mono text-[10px] tracking-[0.26em] text-kn-highlight">CURRENT PHASE</p>
                  <p className="mt-2 text-sm text-kn-highlight">Compiling operational briefing and simulation package.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between text-[10px] font-mono tracking-[0.22em] text-gray-500">
              <span>PIPELINE INTEGRITY</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.05]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-kn-friendly via-kn-highlight to-kn-info"
                style={{ width: `${progress}%`, transition: "width 0.6s ease" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
