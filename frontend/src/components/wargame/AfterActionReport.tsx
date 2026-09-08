'use client';

import { useState } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import { useNotificationStore } from '@/hooks/useNotifications';
import { shareWargame } from '@/lib/api';
import { tWargame } from '@/lib/i18n';
import CommanderStats from '@/components/wargame/CommanderStats';
import TurnLog from '@/components/wargame/TurnLog';
import WargameRecap from '@/components/wargame/WargameRecap';
import LearningCheck from '@/components/wargame/LearningCheck';
import type { GameStateSnapshot, GameTurnRecord, OutcomeType, Scene } from '@/lib/wargame';
import OutcomeCelebration from '@/components/wargame/OutcomeCelebration';
import SimulationDisclaimer from '@/components/legal/SimulationDisclaimer';
import { OUTCOME_STYLES, countryLabel, isCelebrationOutcome } from '@/lib/wargame-ui';

interface AfterActionReportProps {
  sessionId: string;
  outcome: OutcomeType;
  finalScene: Scene;
  turnHistory: GameTurnRecord[];
  playerSide: string;
  cumulativeScore: number;
  decisiveFactors?: string[];
  scenarioTitle?: string;
  resolvedState?: GameStateSnapshot | null;
  onNewWar: () => void;
  isTutorial?: boolean;
}

export default function AfterActionReport({
  sessionId,
  outcome,
  finalScene,
  turnHistory,
  playerSide,
  cumulativeScore,
  decisiveFactors = [],
  scenarioTitle,
  resolvedState,
  onNewWar,
  isTutorial = false,
}: AfterActionReportProps) {

  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const { addNotification } = useNotificationStore();
  const style = OUTCOME_STYLES[outcome] || OUTCOME_STYLES.stalemate;
  const belligerents = Object.keys(finalScene.forces_status);
  const celebrate = isCelebrationOutcome(outcome);
  const hiddenObjective = resolvedState?.hidden_objective;
  const hiddenObjectiveMet = resolvedState?.hidden_objective_met;
  const ladderTrajectory = turnHistory
    .map((turn) => turn.scene.ladder_state)
    .filter((state): state is NonNullable<typeof state> => Boolean(state));

  const ensureShareUrl = async (): Promise<string> => {
    if (shareUrl) {
      return shareUrl.startsWith('http')
        ? shareUrl
        : `${window.location.origin}${shareUrl}`;
    }
    const response = await shareWargame(sessionId);
    const url = `${window.location.origin}${response.share_url}`;
    setShareUrl(url);
    return url;
  };

  const handleCopyLink = async () => {
    setSharing(true);
    try {
      const url = await ensureShareUrl();
      await navigator.clipboard.writeText(url);
      addNotification({
        type: 'info',
        title: tWargame('shared.copied'),
        message: 'Public replay URL copied to clipboard.',
      });
    } catch (err) {
      addNotification({
        type: 'error',
        title: 'Copy failed',
        message: err instanceof Error ? err.message : 'Could not copy share link.',
      });
    } finally {
      setSharing(false);
    }
  };

  const handleShare = async () => {
    setSharing(true);
    try {
      const url = await ensureShareUrl();
      if (navigator.share) {
        await navigator.share({
          title: scenarioTitle ?? 'KshetraNetra after-action report',
          text: `Outcome: ${style.label}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        addNotification({
          type: 'info',
          title: tWargame('shared.copied'),
          message: 'Public replay URL copied to clipboard.',
        });
      }
    } catch (err) {
      addNotification({
        type: 'error',
        title: 'Share failed',
        message: err instanceof Error ? err.message : 'Could not create share link.',
      });
    } finally {
      setSharing(false);
    }
  };

  return (
    <section
      className={`wargame-aar-print-root relative hud-panel overflow-hidden border-l-4 p-5 sm:p-6 ${style.border}`}
      aria-labelledby="aar-heading"
      aria-describedby="aar-outcome-summary"
    >
      <SimulationDisclaimer className="mb-4" />
      {celebrate ? <OutcomeCelebration outcome={outcome} /> : null}
      <div className="wargame-aar-stagger">
        <Eyebrow className={style.color}>{tWargame('aar.title')}</Eyebrow>
        <h3
          id="aar-heading"
          className={`mt-2 font-sans text-display-xs tracking-display-sm ${style.color} ${
            celebrate ? 'wargame-outcome-glow' : ''
          }`}
        >
          {style.label}
        </h3>

        <p
          id="aar-outcome-summary"
          className="mt-4 font-sans text-body-md leading-relaxed text-body"
        >
          {finalScene.situation}
        </p>
      </div>

      <div className="wargame-aar-stagger mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-sm border border-hairline bg-canvas-soft p-4">
          <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm hud-text-readable">
            {tWargame('aar.finalScore')}
          </p>
          <p
            className={`mt-2 font-mono text-2xl ${
              cumulativeScore >= 0 ? 'text-accent-breeze' : 'text-hostile'
            }`}
          >
            {cumulativeScore >= 0 ? '+' : ''}
            {cumulativeScore}
          </p>
          <p className="mt-2 font-mono text-[10px] hud-text-readable">
            {tWargame('aar.turnsFought')}: {turnHistory.length || finalScene.turn}
          </p>
        </div>

        <div className="rounded-sm border border-hairline bg-canvas-soft p-4">
          <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm hud-text-readable">
            {tWargame('aar.belligerents')}
          </p>
          <ul className="mt-2 space-y-1 font-mono text-[10px] hud-text-readable">
            {belligerents.map((code) => (
              <li key={code}>
                {code} · {countryLabel(code)}
                {code === playerSide ? ' (you)' : ''}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {hiddenObjective && hiddenObjectiveMet !== null && hiddenObjectiveMet !== undefined ? (
        <div className="mt-4 rounded-sm border border-hairline bg-canvas-soft p-4">
          <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm hud-text-readable">
            Classified objective
          </p>
          <p className="mt-2 font-mono text-[10px] hud-text-readable">{hiddenObjective.label}</p>
          <p
            className={`mt-2 font-mono text-[11px] ${
              hiddenObjectiveMet ? 'text-accent-breeze' : 'text-hostile'
            }`}
          >
            {hiddenObjectiveMet ? 'Achieved' : 'Not achieved'}
          </p>
        </div>
      ) : null}

      {decisiveFactors.length > 0 ? (
        <div className="mt-4 rounded-sm border border-hairline bg-canvas-soft p-4">
          <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm text-accent-sunset">
            What turned the war
          </p>
          <ul className="mt-2 space-y-1.5 font-mono text-[10px] hud-text-readable">
            {decisiveFactors.map((factor) => (
              <li key={factor}>▸ {factor}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <CommanderStats
        sessionId={sessionId}
        outcome={outcome}
        turnHistory={turnHistory}
        cumulativeScore={cumulativeScore}
        finalScene={finalScene}
        resolvedState={resolvedState}
        playerSide={playerSide}
        scenarioTitle={scenarioTitle}
      />

      <div className="mt-6 overflow-hidden rounded-sm border border-hairline">
        <div className="border-b border-hairline px-4 py-2 font-mono text-[9px] uppercase tracking-caption-mono-sm hud-text-readable">
          Turn timeline
        </div>
        <div className="max-h-[320px] overflow-y-auto p-3">
          <TurnLog turns={turnHistory} playerSide={playerSide} />
        </div>
      </div>

      {ladderTrajectory.length ? (
        <section className="mt-4 rounded-sm border border-accent-sunset/25 bg-canvas-soft p-4" aria-label="Cited escalation ladder trajectory">
          <p className="font-mono text-[9px] uppercase tracking-caption-mono-sm text-accent-sunset">Cited ladder trajectory</p>
          <ol className="mt-3 flex flex-wrap gap-2">
            {ladderTrajectory.map((state, index) => (
              <li key={`${index}-${state.rung}`} className="rounded-sm border border-hairline px-2 py-1 font-mono text-[10px] hud-text-readable">
                T{index + 1}: <span className="text-ink">{state.rung}/16 · {state.label}</span>
                {state.citations[0]?.url ? <a className="hud-focus-ring ml-2 text-accent-breeze underline" href={state.citations[0].url} target="_blank" rel="noreferrer">source</a> : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <LearningCheck sessionId={sessionId} isTutorial={isTutorial} />

      <WargameRecap
        sessionId={sessionId}
        turnCount={turnHistory.length || finalScene.turn}
        scenarioTitle={scenarioTitle}
      />


      <SimulationDisclaimer className="mt-6" />

      <div className="wargame-aar-no-print mt-6 flex flex-wrap gap-3">
        <Button variant="outline-sm" type="button" onClick={() => document.getElementById('wargame-decisions')?.scrollIntoView({ behavior: 'smooth' })}>
          Review decisions
        </Button>
        <Button variant="primary" type="button" onClick={() => void handleCopyLink()} disabled={sharing}>
          {sharing ? tWargame('aar.creatingLink') : tWargame('aar.copyLink')}
        </Button>
        <Button variant="outline-sm" type="button" onClick={onNewWar}>
          {tWargame('aar.startNewWar')}
        </Button>
        <Button
          variant="outline-sm"
          type="button"
          onClick={() => void handleShare()}
          disabled={sharing}
        >
          {sharing ? tWargame('aar.creatingLink') : tWargame('aar.share')}
        </Button>
        <Button variant="outline-sm" href="/play">
          {tWargame('aar.returnHub')}
        </Button>
      </div>
    </section>
  );
}
