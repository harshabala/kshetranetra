import { Card, Eyebrow, SectionHeader } from "@/components/ui";

interface EnrichmentStep {
  step: string;
  detail: string;
}

const systemChannels = [
  "SIGINT ingest",
  "Force resolution",
  "Alliance graph",
  "Terrain analysis",
  "Threat model",
];

export default function EnrichmentLoader({ steps }: { steps: EnrichmentStep[] }) {
  const progress = Math.min(steps.length * 18, 92);

  return (
    <div className="min-h-screen overflow-hidden bg-canvas px-6 py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <Card padding="xl">
          <SectionHeader
            eyebrow="System boot"
            title="Initializing theater stack"
            subtitle="The platform is parsing intent, assembling force posture, loading geography, and compiling a mission-grade briefing."
            titleClassName="font-sans text-display-sm md:text-display-md font-normal tracking-display-sm text-ink"
            subtitleClassName="font-sans text-body-sm text-body mt-4 max-w-md"
            eyebrowClassName="mb-3 text-accent-sunset-soft"
          />

          <div className="mt-8 grid grid-cols-5 gap-2">
            {systemChannels.map((channel, index) => (
              <Card key={channel} padding="sm" className="bg-canvas-soft">
                <div className={`mb-3 h-1 rounded-pill ${index < steps.length ? "bg-accent-breeze" : "bg-canvas-mid"}`} />
                <Eyebrow className="text-caption-mono-sm text-body-mid">{channel}</Eyebrow>
              </Card>
            ))}
          </div>
        </Card>

        <Card padding="xl">
          <div className="flex items-start justify-between gap-6 border-b border-hairline pb-5">
            <div>
              <Eyebrow className="text-caption-mono-sm text-accent-twilight">Enrichment sequence</Eyebrow>
              <p className="mt-2 text-body-sm text-body-mid">
                Sequential validation across intelligence, terrain, and force models.
              </p>
            </div>
            <div className="rounded-pill border border-accent-sunset/20 bg-accent-sunset/10 px-3 py-1 font-mono text-caption-mono-sm tracking-caption-mono-sm text-accent-sunset">
              Running
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {steps.map((step, index) => (
              <Card key={`${step.step}-${index}`} padding="md" className="flex items-start gap-4 bg-canvas-soft">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-pill border border-accent-breeze/30 bg-accent-breeze/10 font-mono text-body-sm text-accent-breeze">
                  ✓
                </div>
                <div>
                  <Eyebrow className="text-caption-mono-sm text-body-mid">{step.step.replace(/_/g, " ")}</Eyebrow>
                  <p className="mt-2 text-body-sm text-body">{step.detail}</p>
                </div>
              </Card>
            ))}

            <Card padding="md" className="border-accent-sunset-soft/20 bg-accent-sunset/5">
              <div className="flex items-center gap-4">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-pill border border-accent-sunset-soft/30 bg-accent-sunset/10 font-mono text-body-sm text-accent-sunset-soft">
                  ◐
                </div>
                <div>
                  <Eyebrow className="text-caption-mono-sm text-accent-sunset-soft">Current phase</Eyebrow>
                  <p className="mt-2 text-body-sm text-accent-sunset-soft">
                    Compiling operational briefing and simulation package.
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <div className="mt-8">
            <div className="flex items-center justify-between font-mono text-caption-mono-sm tracking-caption-mono-sm text-body-mid">
              <span>Pipeline integrity</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-pill bg-canvas-mid">
              <div
                className="h-full rounded-pill bg-accent-breeze"
                style={{ width: `${progress}%`, transition: "width 0.6s ease" }}
              />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}