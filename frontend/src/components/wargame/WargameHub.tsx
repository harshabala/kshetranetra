'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import ScenarioPresets from '@/components/ScenarioPresets';
import { Button, Card, Eyebrow, SectionHeader } from '@/components/ui';
import { knClasses } from '@/lib/design-tokens';
import { getIntelFreshness, getLLMSettings, getWargameTelemetrySummary, listWargamePresets, type IntelFreshness } from '@/lib/api';
import {
  DEFAULT_WARGAME_SIDES,
  SCENARIO_PRESETS,
  type ScenarioPreset,
} from '@/lib/scenarioPresets';
import type { WargamePresetSummary } from '@/lib/wargame';
import { GRADE_STYLES, getLifetimeSummary, loadCommanderStats } from '@/lib/commander-stats';
import { countryLabel } from '@/lib/wargame-ui';
import { isWargameTutorialDone } from '@/lib/wargame-tutorial';
import { useTabMotion, motionDataAttr } from '@/hooks/useWargameMotion';
import { formatResolveEta, getResolveP50Ms } from '@/lib/wargame-resolve-timing';
import WargameErrorBanner from '@/components/wargame/WargameErrorBanner';
import type { ApiError } from '@/lib/api-errors';

interface WargameHubProps {
  onStart: (options: {
    prompt?: string;
    presetId?: string;
    triggerId?: string;
    playerSide: string;
    tutorial?: boolean;
  }) => void;
  onRetryError?: () => void;
  starting: boolean;
  error: string | ApiError | null;
}

function toScenarioPreset(preset: WargamePresetSummary): ScenarioPreset {
  const hook =
    preset.briefing.length > 140 ? `${preset.briefing.slice(0, 137)}…` : preset.briefing;
  return {
    id: preset.id,
    title: preset.title,
    subtitle: preset.subtitle,
    hook,
    prompt: preset.prompt,
    region: {
      lat: preset.region.lat ?? 20,
      lng: preset.region.lng ?? 0,
    },
    tags: preset.tags,
    sides: preset.sides,
    defaultSide: preset.default_side,
    triggers: preset.triggers,
    curation: preset.curation,
  };
}

function isEnginePlayable(settings: {
  engine_ready?: boolean;
  api_key_set?: boolean;
  provider?: string;
  reachable?: boolean;
}): boolean {
  const provider = settings.provider || '';
  // Composer smoke path: never gate /play on a Settings visit or generation probe.
  if (provider === 'composer') return true;
  if (settings.engine_ready) return true;
  if (provider === 'ollama' && settings.reachable) return true;
  return Boolean(settings.api_key_set && settings.reachable);
}

export default function WargameHub({ onStart, onRetryError, starting, error }: WargameHubProps) {
  const searchParams = useSearchParams();
  const presetFromUrl = searchParams.get('preset');
  const tutorialFromUrl = searchParams.get('tutorial') === '1';
  const [tutorialDone, setTutorialDone] = useState(false);
  const fallbackErrant = SCENARIO_PRESETS.find((p) => p.id === 'errant-missile');
  const [presets, setPresets] = useState<ScenarioPreset[]>(SCENARIO_PRESETS);
  const [selectedPreset, setSelectedPreset] = useState<ScenarioPreset | null>(
    fallbackErrant || null
  );
  const [customPrompt, setCustomPrompt] = useState(fallbackErrant?.prompt || '');
  const [playerSide, setPlayerSide] = useState(
    fallbackErrant?.defaultSide || 'IND'
  );
  const [selectedTriggerId, setSelectedTriggerId] = useState<string | undefined>();
  const [engineReady, setEngineReady] = useState(true);
  const [provider, setProvider] = useState<string>('composer');
  const [engineStatus, setEngineStatus] = useState<string | null>(null);
  const [engineWarning, setEngineWarning] = useState<string | null>(null);
  const [careerSummary, setCareerSummary] = useState(() => getLifetimeSummary(loadCommanderStats()));
  const [resolveEta, setResolveEta] = useState<string | null>(null);
  const [communityAvgLlmCalls, setCommunityAvgLlmCalls] = useState<number | null>(null);
  const [intelFreshness, setIntelFreshness] = useState<IntelFreshness | null>(null);

  useEffect(() => {
    setTutorialDone(isWargameTutorialDone());
    setCareerSummary(getLifetimeSummary(loadCommanderStats()));
    setResolveEta(formatResolveEta(getResolveP50Ms()));
  }, []);

  useEffect(() => {
    getWargameTelemetrySummary()
      .then((summary) => {
        if (summary.sessions_with_turns > 0) {
          setCommunityAvgLlmCalls(summary.avg_llm_calls);
        }
      })
      .catch(() => {
        // Hub still works without community telemetry.
      });
  }, []);

  useEffect(() => {
    listWargamePresets()
      .then((response) => {
        if (response.presets.length === 0) return;
        const mapped = response.presets.map(toScenarioPreset);
        setPresets(mapped);
        const preferredId = presetFromUrl || 'errant-missile';
        const chosen =
          mapped.find((p) => p.id === preferredId) ??
          mapped.find((p) => p.id === 'errant-missile') ??
          mapped[0];
        setSelectedPreset(chosen);
        setCustomPrompt(chosen.prompt);
        setPlayerSide(chosen.defaultSide || chosen.sides?.[0] || 'IND');
        setSelectedTriggerId(chosen.triggers?.[0]?.id);
      })
      .catch(() => {
        setPresets(SCENARIO_PRESETS);
      });
  }, [presetFromUrl]);

  useEffect(() => {
    const sides = selectedPreset?.curation ? (selectedPreset.sides ?? []).slice(0, 2) : [];
    const dyad = sides.length === 2 ? sides.join('-') : null;
    let active = true;
    setIntelFreshness(null);
    if (!dyad) return () => { active = false; };
    getIntelFreshness(dyad)
      .then((freshness) => { if (active) setIntelFreshness(freshness); })
      .catch(() => { if (active) setIntelFreshness({ dyad, label: 'UNAVAILABLE', staleness_days: null, collected_on: null }); });
    return () => { active = false; };
  }, [selectedPreset]);

  useEffect(() => {
    getLLMSettings()
      .then((settings) => {
        const resolvedProvider = settings.provider || 'composer';
        setProvider(resolvedProvider);
        const ready = isEnginePlayable(settings);
        setEngineReady(ready);
        if (!ready) {
          setEngineStatus(
            settings.reachable_error ||
              settings.generation_error ||
              'Simulation engine not ready — check Settings or switch to Composer.'
          );
          setEngineWarning(null);
        } else {
          setEngineStatus(null);
          if (
            resolvedProvider === 'composer' &&
            settings.reachable === false
          ) {
            setEngineWarning(
              settings.reachable_error ||
                'Composer probe failed — you can still try Start war.'
            );
          } else {
            setEngineWarning(null);
          }
        }
      })
      .catch(() => {
        // Composer smoke path: don't block play if settings fetch fails transiently.
        setEngineReady(true);
        setProvider('composer');
        setEngineStatus(null);
        setEngineWarning(null);
      });
  }, []);

  const availableSides = useMemo(() => {
    if (selectedPreset?.sides?.length) return selectedPreset.sides;
    return [...DEFAULT_WARGAME_SIDES];
  }, [selectedPreset]);

  const promptReady = customPrompt.trim().length > 0;
  const canStart = promptReady && engineReady && !starting;

  const handlePresetSelect = (preset: ScenarioPreset) => {
    setSelectedPreset(preset);
    setCustomPrompt(preset.prompt);
    setPlayerSide(preset.defaultSide || preset.sides?.[0] || 'IND');
    setSelectedTriggerId(preset.triggers?.[0]?.id);
  };

  const handleStart = () => {
    if (!engineReady) return;
    if (selectedPreset) {
      onStart({ presetId: selectedPreset.id, playerSide, triggerId: selectedTriggerId });
      return;
    }
    const prompt = customPrompt.trim();
    if (!prompt) return;
    onStart({ prompt, playerSide });
  };

  const handleStartTutorial = () => {
    if (!engineReady || starting) return;
    const errant =
      presets.find((p) => p.id === 'errant-missile') ??
      selectedPreset ??
      presets[0];
    if (!errant) return;
    setSelectedPreset(errant);
    setCustomPrompt(errant.prompt);
    setPlayerSide(errant.defaultSide || errant.sides?.[0] || 'IND');
    setSelectedTriggerId(errant.triggers?.[0]?.id);
    onStart({
      presetId: errant.id,
      playerSide: errant.defaultSide || errant.sides?.[0] || 'IND',
      triggerId: errant.triggers?.[0]?.id,
      tutorial: true,
    });
  };

  const usingComposer = provider === 'composer';
  const engineCardState = !engineReady ? 'blocked' : usingComposer ? 'composer' : 'ready';
  const engineCardMotion = useTabMotion(engineCardState);

  return (
    <div className="relative mx-auto max-w-5xl px-4 py-8 pb-16 sm:px-6">
      <a href="#wargame-hub-start" className="skip-link">
        Skip to start controls
      </a>
      <div className="text-center">
        <SectionHeader
          eyebrow="Turn-based wargame"
          title="Choose your war."
          subtitle="Pick a scenario, select the nation you command, and hit Start war. Errant Missile is pre-selected — no Settings visit required when Composer is active."
          eyebrowClassName="text-accent-sunset mb-3"
          titleClassName="font-sans text-display-lg font-normal tracking-display-lg text-ink"
          subtitleClassName="font-sans text-body-lg text-body-mid mt-4 max-w-2xl mx-auto"
        />
      </div>

      <Card padding="md" className="mt-8 border-accent-sunset/25 bg-canvas-soft">
        <Eyebrow className="text-accent-sunset">New here?</Eyebrow>
        <p className="mt-2 text-body-sm text-body-mid">
          Command one nation through a crisis — one decision per turn, live escalation on the map,
          after-action report at the end. Takes about 60 seconds to learn.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button
            variant="outline-sm"
            type="button"
            onClick={handleStartTutorial}
            disabled={!engineReady || starting}
            className="border-accent-sunset/40 text-accent-sunset"
          >
            Start tutorial (Errant Missile)
          </Button>
          {resolveEta || communityAvgLlmCalls !== null ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] hud-text-readable">
              {resolveEta ? <span>Typical turn resolve: {resolveEta}</span> : null}
              {communityAvgLlmCalls !== null ? (
                <span>Community avg: {communityAvgLlmCalls} LLM calls/turn</span>
              ) : null}
            </div>
          ) : null}
        </div>
      </Card>

      {careerSummary.warsPlayed > 0 ? (
        <Card padding="md" className="mt-8 border-accent-breeze/25 bg-canvas-soft">
          <Eyebrow className="text-accent-breeze">Commander career</Eyebrow>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] hud-text-readable">
            <span>
              Wars fought: <span className="text-ink">{careerSummary.warsPlayed}</span>
            </span>
            <span>
              Victories: <span className="text-accent-breeze">{careerSummary.wins}</span>
            </span>
            <span>
              Avg score:{' '}
              <span
                className={
                  careerSummary.averageScore >= 0 ? 'text-accent-breeze' : 'text-hostile'
                }
              >
                {careerSummary.averageScore >= 0 ? '+' : ''}
                {careerSummary.averageScore}
              </span>
            </span>
            {careerSummary.bestGrade ? (
              <span>
                Best rating:{' '}
                <span className={GRADE_STYLES[careerSummary.bestGrade].color}>
                  {careerSummary.bestGrade}
                </span>{' '}
                ({careerSummary.bestRating}/100)
              </span>
            ) : null}
          </div>
        </Card>
      ) : null}

      <Card padding="xl" className="mt-8">
        <Eyebrow className="text-accent-breeze">Scenario</Eyebrow>
        <textarea
          aria-label="Scenario conflict theater description"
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

        <ScenarioPresets
          presets={presets}
          onSelect={handlePresetSelect}
          selectedId={selectedPreset?.id ?? null}
          disabled={starting}
        />

        {selectedPreset?.triggers?.length ? (
          <div className="mt-6 border-t border-hairline pt-6">
            <Eyebrow className="text-body-mid">Crisis trigger</Eyebrow>
            <p className="mt-2 text-body-sm hud-text-readable">
              Choose the cited incident that opens this curated scenario.
            </p>
            <div className="mt-3 grid gap-2">
              {selectedPreset.triggers.map((trigger) => {
                const active = selectedTriggerId === trigger.id;
                return (
                  <button
                    key={trigger.id}
                    type="button"
                    disabled={starting}
                    onClick={() => setSelectedTriggerId(trigger.id)}
                    aria-pressed={active}
                    className={`rounded-sm border p-3 text-left transition ${
                      active
                        ? 'border-accent-breeze bg-accent-breeze/10'
                        : 'border-hairline hover:border-accent-breeze/40'
                    }`}
                  >
                    <span className="font-mono text-[11px] text-ink">{trigger.title}</span>
                    <span className="mt-1 block text-body-sm text-body-mid">{trigger.summary}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {selectedPreset?.curation ? (
          <div className="mt-4 rounded-sm border border-hairline bg-canvas-soft p-3" aria-label="Curated scenario provenance">
            <Eyebrow className="text-body-mid">Curated scenario</Eyebrow>
            <p className="mt-1 text-body-sm hud-text-readable">
              Pack v{selectedPreset.curation.pack_version} · {selectedPreset.curation.confidence} confidence · reviewed {new Date(selectedPreset.curation.freshness).toLocaleDateString()}
            </p>
            {intelFreshness ? (
              <p className="mt-1 font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid" aria-label="Live intelligence freshness">
                Intel {intelFreshness.label}{intelFreshness.staleness_days === null ? '' : ` · ${intelFreshness.staleness_days}d old`}
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="mt-8 border-t border-hairline pt-6">
          <Eyebrow className="text-body-mid">Your nation</Eyebrow>
          <p className="mt-2 text-body-sm hud-text-readable">
            You will issue orders as commander of this side.
          </p>
          <div
            className="mt-4 flex flex-wrap gap-2"
            role="radiogroup"
            aria-label="Select your nation"
          >
            {availableSides.map((code) => {
              const active = playerSide === code;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  disabled={starting}
                  aria-checked={active}
                  onClick={() => setPlayerSide(code)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setPlayerSide(code);
                    }
                  }}
                  className={`wargame-pressable hud-focus-ring rounded-sm border px-3 py-2 font-mono text-[11px] uppercase tracking-caption-mono-sm transition ${
                    active
                      ? 'border-accent-breeze bg-accent-breeze/10 text-accent-breeze'
                      : 'border-hairline hud-text-readable hover:border-accent-breeze/40 hover:text-ink'
                  }`}
                >
                  {code} · {countryLabel(code)}
                </button>
              );
            })}
          </div>
        </div>

        {!engineReady || usingComposer ? (
          <div className="wargame-card-enter mt-6" {...motionDataAttr(engineCardMotion)}>
            {!engineReady ? (
              <Card padding="md" className="border-accent-sunset/30 bg-canvas-soft">
                <Eyebrow className="text-accent-sunset">Simulation engine</Eyebrow>
                <p className="mt-2 text-body-sm text-body-mid">
                  {engineStatus ||
                    'Configure an LLM provider in Settings. Use Composer for a no-key smoke path.'}
                </p>
                <Button variant="outline-sm" href="/settings/llm" className="mt-3 text-accent-sunset">
                  Open LLM settings
                </Button>
              </Card>
            ) : (
              <Card padding="md" className="border-accent-breeze/30 bg-canvas-soft">
                <Eyebrow className="text-accent-breeze">Composer provider</Eyebrow>
                <p className="mt-2 text-body-sm text-body-mid">
                  Ready to play — no API key or Settings save required.
                </p>
                {engineWarning ? (
                  <p className="mt-2 font-mono text-[11px] text-accent-sunset">{engineWarning}</p>
                ) : null}
              </Card>
            )}
          </div>
        ) : null}

        {error ? (
          <div className="mt-4">
            <WargameErrorBanner error={error} onRetry={onRetryError} />
          </div>
        ) : null}

        <div
          id="wargame-hub-start"
          className={`mt-6 rounded-sm border p-4 transition-all duration-300 ${
            canStart
              ? 'border-accent-breeze/60 bg-accent-breeze/10 ring-1 ring-accent-breeze/40'
              : 'border-hairline bg-white/[0.02]'
          }`}
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-caption-mono-sm hud-text-readable">
                {selectedPreset ? (
                  <>
                    Selected:{' '}
                    <span className="text-accent-breeze">{selectedPreset.title}</span>
                    {' · '}
                    commanding <span className="text-accent-breeze">{playerSide}</span>
                  </>
                ) : (
                  <>
                    Pick a scenario above —{' '}
                    <span className="text-accent-sunset">Errant Missile</span> is recommended.
                  </>
                )}
              </p>
              {canStart ? (
                <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] tracking-caption-mono-sm text-accent-breeze">
                  <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-accent-breeze" />
                  READY TO LAUNCH
                </p>
              ) : !promptReady ? (
                <p className="mt-2 font-mono text-[11px] text-accent-sunset">
                  Add a scenario prompt or pick a preset to enable Start war.
                </p>
              ) : !engineReady ? (
                <p className="mt-2 font-mono text-[11px] text-accent-sunset">
                  Start war unlocks when the simulation engine is ready.
                </p>
              ) : null}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                variant="primary"
                type="button"
                onClick={handleStart}
                disabled={!canStart}
                aria-pressed={canStart}
                className={
                  canStart
                    ? 'min-w-[9.5rem] border-accent-breeze bg-accent-breeze text-canvas shadow-[0_0_24px_rgba(var(--accent-breeze-rgb,96,165,250),0.35)] ring-2 ring-accent-breeze/60 ring-offset-2 ring-offset-canvas hover:bg-accent-breeze/90'
                    : 'min-w-[9.5rem] opacity-50'
                }
              >
                {starting ? 'Opening theater…' : 'Start war'}
              </Button>
              <Button
                variant="outline-sm"
                type="button"
                onClick={handleStartTutorial}
                disabled={!engineReady || starting}
                className="min-w-[9.5rem] border-accent-sunset/40 text-accent-sunset hover:border-accent-sunset/60"
              >
                {starting && tutorialFromUrl ? 'Opening tutorial…' : 'Start tutorial'}
              </Button>
            </div>
          </div>
          {!tutorialDone ? (
            <p className="mt-3 font-mono text-[11px] hud-text-readable">
              New here?{' '}
              <span className="text-accent-sunset">Start tutorial</span> walks you through turns
              1–3 on Errant Missile.
            </p>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
