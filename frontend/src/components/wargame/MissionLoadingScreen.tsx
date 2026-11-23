'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import TheaterDiagram from '@/components/wargame/TheaterDiagram';
import WargameMotionOverlay from '@/components/wargame/WargameMotionOverlay';
import { useWargameImageSlot } from '@/hooks/useWargameImageSlot';
import { tWargame } from '@/lib/i18n';
import type { Choice, LoadingBrief, Scene } from '@/lib/wargame';

const MIN_DISPLAY_MS = 2600;
const AUTO_ADVANCE_MS = 4200;

interface MissionLoadingScreenProps {
  open: boolean;
  scene: Scene;
  sessionId: string;
  playerSide: string;
  onComplete: () => void;
  /** Live SSE phase label while a turn is resolving (Batch 15). */
  progressPhaseLabel?: string | null;
}

function objectivesFromChoices(choices: Choice[]): string[] {
  return choices.slice(0, 3).map((c) => c.label);
}

export default function MissionLoadingScreen({
  open,
  scene,
  sessionId,
  playerSide,
  onComplete,
  progressPhaseLabel,
}: MissionLoadingScreenProps) {
  const brief: LoadingBrief = scene.visuals.loading_brief;
  const [progress, setProgress] = useState(0);
  const [artRevealed, setArtRevealed] = useState(false);
  const objectives = objectivesFromChoices(scene.choices);
  const insetImage = useWargameImageSlot({
    sessionId,
    turn: scene.turn,
    slot: 'inset',
  });
  const heroImage = useWargameImageSlot({
    sessionId,
    turn: scene.turn,
    slot: 'hero',
  });
  const artUrl = insetImage.objectUrl ?? heroImage.objectUrl;
  const artStatus = insetImage.objectUrl
    ? insetImage.status
    : heroImage.objectUrl
      ? heroImage.status
      : insetImage.status === 'loading'
        ? heroImage.status
        : insetImage.status;

  const finish = useCallback(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (!open) {
      setProgress(0);
      return;
    }

    const started = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - started;
      setProgress(Math.min(100, (elapsed / AUTO_ADVANCE_MS) * 100));
    }, 80);

    const autoTimer = window.setTimeout(() => {
      finish();
    }, AUTO_ADVANCE_MS);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(autoTimer);
    };
  }, [finish, open]);

  useEffect(() => {
    if (artUrl) {
      setArtRevealed(false);
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setArtRevealed(true));
      });
      return () => cancelAnimationFrame(frame);
    }
    setArtRevealed(false);
  }, [artUrl]);

  const canSkip = progress >= (MIN_DISPLAY_MS / AUTO_ADVANCE_MS) * 100;
  const showDiagram = !artUrl;

  return (
    <WargameMotionOverlay
      open={open}
      zIndexClass="z-[60]"
      panelClassName="max-w-4xl"
      className="bg-canvas/95 backdrop-blur-md"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="text-center">
          <Eyebrow className="text-accent-sunset">
            {tWargame('mission.brief')} · {tWargame('mission.turn')} {scene.turn}
          </Eyebrow>
          <h2 className="mt-2 font-mono text-[13px] uppercase tracking-caption-mono-sm text-ink">
            {scene.map.focus_region}
          </h2>
          <p className="mt-1 font-mono text-[11px] text-body-mid">
            {scene.sim_time} · {playerSide} command · Escalation {scene.escalation_level}/10
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-[1.1fr_0.9fr]">
          <div className="hud-panel relative aspect-video overflow-hidden md:aspect-auto md:min-h-[280px]">
            {artUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={artUrl}
                alt="Mission loading diagram"
                className="wargame-art-reveal h-full w-full object-cover"
                data-revealed={artRevealed ? 'true' : 'false'}
              />
            ) : showDiagram ? (
              <TheaterDiagram map={scene.map} />
            ) : (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-3 bg-gradient-to-br from-canvas via-canvas-soft to-canvas px-6 text-center">
                <div className="h-12 w-full max-w-[220px] animate-pulse rounded-sm bg-canvas-mid/50" />
                <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
                  {tWargame('mission.generatingArt')}
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-canvas/90 to-transparent px-4 py-3">
              <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
                {artStatus === 'ready'
                  ? 'Generated theater art'
                  : artStatus === 'loading'
                    ? brief.image_prompt_hint
                    : `${brief.image_prompt_hint} · using diagram fallback`}
              </p>
            </div>
          </div>

          <div className="hud-panel flex flex-col p-5">
            <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-breeze">
              {tWargame('mission.situationBrief')}
            </p>
            <p className="mt-3 flex-1 font-sans text-body-sm leading-relaxed text-ink">
              {brief.text}
            </p>

            {objectives.length > 0 ? (
              <div className="mt-4 border-t border-hairline pt-4">
                <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
                  {tWargame('mission.decisionObjectives')}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {objectives.map((obj) => (
                    <li key={obj} className="font-mono text-[11px] text-body-mid">
                      ▸ {obj}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-1 overflow-hidden rounded-full bg-canvas-mid">
            <div
              className="h-full bg-accent-sunset transition-[width] duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[11px] text-body-mid">
              {progressPhaseLabel ?? tWargame('mission.adjudicatingDefault')}
            </p>
            <Button
              variant="outline-sm"
              type="button"
              disabled={!canSkip}
              onClick={finish}
            >
              {canSkip ? tWargame('mission.enterTheater') : tWargame('mission.briefing')}
            </Button>
          </div>
        </div>
      </div>
    </WargameMotionOverlay>
  );
}