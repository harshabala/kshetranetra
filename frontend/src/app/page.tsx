'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ScenarioPresets from '@/components/ScenarioPresets';
import { Button, SectionHeader } from '@/components/ui';
import { listWargamePresets } from '@/lib/api';
import { knClasses } from '@/lib/design-tokens';
import {
  SCENARIO_PRESETS,
  type ScenarioPreset,
} from '@/lib/scenarioPresets';
import type { WargamePresetSummary } from '@/lib/wargame';

function toScenarioPreset(preset: WargamePresetSummary): ScenarioPreset {
  return {
    id: preset.id,
    title: preset.title,
    subtitle: preset.subtitle,
    prompt: preset.prompt,
    region: {
      lat: preset.region.lat ?? 20,
      lng: preset.region.lng ?? 0,
    },
    tags: preset.tags,
    sides: preset.sides,
    defaultSide: preset.default_side,
  };
}

export default function Home() {
  const [presets, setPresets] = useState<ScenarioPreset[]>(
    SCENARIO_PRESETS.slice(0, 4)
  );
  const errant = presets.find((p) => p.id === 'errant-missile') ?? presets[0];

  useEffect(() => {
    listWargamePresets()
      .then((response) => {
        if (response.presets.length > 0) {
          setPresets(response.presets.slice(0, 4).map(toScenarioPreset));
        }
      })
      .catch(() => {
        setPresets(SCENARIO_PRESETS.slice(0, 4));
      });
  }, []);

  return (
    <main className="min-h-screen bg-canvas text-body">
      <div className="w-full border-b border-hairline py-2 px-4 text-center">
        <span className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
          TURN-BASED GEOPOLITICAL WARGAME
        </span>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-12 md:py-20 space-y-14">
        <header className="text-center space-y-6">
          <SectionHeader
            eyebrow="KshetraNetra"
            title="Start a war."
            subtitle="Command a nation through a live crisis — map highlights, escalation, domain panels, and decisions that branch into alternate timelines."
            eyebrowClassName="text-accent-sunset mb-3"
            titleClassName="font-sans text-display-xl md:text-[3.5rem] font-normal tracking-display-lg text-ink"
            subtitleClassName="font-sans text-body-lg text-body-mid mt-4 max-w-2xl mx-auto"
          />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button href="/play" variant="primary" className="px-8 py-3">
              Start war →
            </Button>
            <Button href="/my-wars" variant="outline">
              My wars
            </Button>
            <Button href="/codex" variant="outline-sm">
              Open codex
            </Button>
          </div>
        </header>

        <section className={`${knClasses.card} p-6 md:p-8 space-y-6`}>
          <div className="text-center">
            <p className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-accent-breeze">
              Featured scenarios
            </p>
            <p className="mt-2 text-body-md text-body-mid">
              Errant Missile is the canonical demo — pre-selected on the play screen.
            </p>
          </div>
          <ScenarioPresets
            presets={presets}
            selectedId={errant?.id ?? null}
            onSelect={(preset) => {
              window.location.href = `/play?preset=${preset.id}`;
            }}
          />
          <div className="text-center">
            <Link
              href="/play"
              className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-breeze hover:underline"
            >
              View all presets on Play →
            </Link>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: 'Play',
              body: 'Turn-based wargame loop with mission briefings, tactical map, and nuclear gates.',
              href: '/play',
            },
            {
              title: 'My Wars',
              body: 'Resume active theaters, replay completed campaigns, branch alternate timelines.',
              href: '/my-wars',
            },
            {
              title: 'Codex',
              body: 'Forces, nuclear arsenals, cyber, diplomacy — 100+ reference articles.',
              href: '/codex',
            },
          ].map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="rounded-sm border border-hairline bg-canvas-soft p-5 transition hover:border-accent-breeze/40"
            >
              <p className="font-mono text-[10px] uppercase tracking-caption-mono-sm text-accent-sunset">
                {card.title}
              </p>
              <p className="mt-2 text-sm text-body-mid leading-relaxed">{card.body}</p>
            </Link>
          ))}
        </section>

        <footer className="border-t border-hairline pt-6 flex flex-wrap justify-between gap-4 items-center">
          <p className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
            Simulation engine · LLM game master · Async theater imagery
          </p>
          <Link
            href="/war-room"
            className="font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid hover:text-ink"
          >
            Legacy war room →
          </Link>
        </footer>
      </div>
    </main>
  );
}