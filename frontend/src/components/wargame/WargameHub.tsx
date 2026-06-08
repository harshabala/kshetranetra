'use client';

import { useEffect, useMemo, useState } from 'react';
import ScenarioPresets from '@/components/ScenarioPresets';
import { Button, Card, Eyebrow, SectionHeader } from '@/components/ui';
import { knClasses } from '@/lib/design-tokens';
import { getLLMSettings } from '@/lib/api';
import {
  DEFAULT_WARGAME_SIDES,
  SCENARIO_PRESETS,
  type ScenarioPreset,
} from '@/lib/scenarioPresets';
import { countryLabel } from '@/lib/wargame-ui';

interface WargameHubProps {
  onStart: (prompt: string, playerSide: string) => void;
  starting: boolean;
  error: string | null;
}

export default function WargameHub({ onStart, starting, error }: WargameHubProps) {
  const errantPreset = SCENARIO_PRESETS.find((p) => p.id === 'errant-missile');
  const [selectedPreset, setSelectedPreset] = useState<ScenarioPreset | null>(
    errantPreset || null
  );
  const [customPrompt, setCustomPrompt] = useState(errantPreset?.prompt || '');
  const [playerSide, setPlayerSide] = useState(
    errantPreset?.defaultSide || 'IND'
  );
  const [engineReady, setEngineReady] = useState(true);
  const [provider, setProvider] = useState<string>('');

  useEffect(() => {
    getLLMSettings()
      .then((settings) => {
        setEngineReady(settings.engine_ready ?? settings.api_key_set);
        setProvider(settings.provider || '');
      })
      .catch(() => setEngineReady(false));
  }, []);

  const availableSides = useMemo(() => {
    if (selectedPreset?.sides?.length) return selectedPreset.sides;
    return [...DEFAULT_WARGAME_SIDES];
  }, [selectedPreset]);

  const handlePresetSelect = (preset: ScenarioPreset) => {
    setSelectedPreset(preset);
    setCustomPrompt(preset.prompt);
    setPlayerSide(preset.defaultSide || preset.sides?.[0] || 'IND');
  };

  const handleStart = () => {
    const prompt = customPrompt.trim();
    if (!prompt) return;
    onStart(prompt, playerSide);
  };

  const usingComposer = provider === 'composer';

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6">
      <div className="text-center">
        <SectionHeader
          eyebrow="Turn-based wargame"
          title="Choose your war."
          subtitle="Pick a scenario, select the nation you command, and let the game master adjudicate each turn. Smoke-test with Composer — no external API key required."
          eyebrowClassName="text-accent-sunset mb-3"
          titleClassName="font-sans text-display-lg font-normal tracking-display-lg text-ink"
          subtitleClassName="font-sans text-body-lg text-body-mid mt-4 max-w-2xl mx-auto"
        />
      </div>

      <Card padding="xl" className="mt-8">
        <Eyebrow className="text-accent-breeze">Scenario</Eyebrow>
        <textarea
          value={customPrompt}
          onChange={(e) => {
            setCustomPrompt(e.target.value);
            if (selectedPreset && e.target.value !== selectedPreset.prompt) {
              setSelectedPreset(null);
            }
          }}
          placeholder="Describe the conflict theater…"
          className={`${knClasses.input} mt-3 h-28 resize-y text-body-md`}
          disabled={starting}
        />

        <ScenarioPresets onSelect={handlePresetSelect} disabled={starting} />

        <div className="mt-8 border-t border-hairline pt-6">
          <Eyebrow className="text-body-mid">Your nation</Eyebrow>
          <p className="mt-2 text-body-sm text-body-mid">
            You will issue orders as commander of this side.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {availableSides.map((code) => {
              const active = playerSide === code;
              return (
                <button
                  key={code}
                  type="button"
                  disabled={starting}
                  onClick={() => setPlayerSide(code)}
                  className={`rounded-sm border px-3 py-2 font-mono text-[10px] uppercase tracking-caption-mono-sm transition ${
                    active
                      ? 'border-accent-breeze bg-accent-breeze/10 text-accent-breeze'
                      : 'border-hairline text-body-mid hover:border-accent-breeze/40 hover:text-ink'
                  }`}
                >
                  {code} · {countryLabel(code)}
                </button>
              );
            })}
          </div>
        </div>

        {!engineReady ? (
          <Card padding="md" className="mt-6 border-accent-sunset/30 bg-canvas-soft">
            <Eyebrow className="text-accent-sunset">Simulation engine</Eyebrow>
            <p className="mt-2 text-body-sm text-body-mid">
              Configure an LLM provider in Settings. Use <strong>Composer</strong> for a
              no-key smoke path.
            </p>
            <Button variant="outline-sm" href="/settings/llm" className="mt-3 text-accent-sunset">
              Open LLM settings
            </Button>
          </Card>
        ) : usingComposer ? (
          <Card padding="md" className="mt-6 border-accent-breeze/30 bg-canvas-soft">
            <Eyebrow className="text-accent-breeze">Composer provider</Eyebrow>
            <p className="mt-2 text-body-sm text-body-mid">
              Ready for smoke testing — no external API key required.
            </p>
          </Card>
        ) : null}

        {error ? (
          <div className="mt-4 rounded-sm border border-hostile/30 bg-canvas-soft p-3 font-mono text-body-sm text-hostile">
            {error}
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-caption-mono-sm text-body-mid">
            Recommended smoke preset: <span className="text-accent-sunset">Errant Missile</span>
          </p>
          <Button
            variant="primary"
            type="button"
            onClick={handleStart}
            disabled={starting || !customPrompt.trim() || !engineReady}
          >
            {starting ? 'Opening theater…' : 'Start war'}
          </Button>
        </div>
      </Card>
    </div>
  );
}