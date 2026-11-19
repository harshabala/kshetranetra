'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';

const DecisionDeck = dynamic(() => import('@/components/wargame/DecisionDeck'), { ssr: false, loading: () => <p className="p-4 text-center font-mono text-[12px] text-body-mid">Loading decision deck...</p> });
const AfterActionReport = dynamic(() => import('@/components/wargame/AfterActionReport'), { ssr: false, loading: () => <p className="p-4 text-center font-mono text-[12px] text-body-mid">Loading after-action report...</p> });
import WargameAnimatedBanner from '@/components/wargame/WargameAnimatedBanner';
import WargameMapPanel from '@/components/wargame/WargameMapPanel';
import WargameMotionOverlay from '@/components/wargame/WargameMotionOverlay';
import { Button, Eyebrow } from '@/components/ui';
import {
  useInputModality,
  usePulseReveal,
  useTabMotion,
  motionDataAttr,
} from '@/hooks/useWargameMotion';
import { useResolveOverlay } from '@/hooks/useResolveOverlay';
import LLMDegradationBanner from '@/components/LLMDegradationBanner';
import WargameErrorBanner from '@/components/wargame/WargameErrorBanner';
import type { useWargame } from '@/hooks/useWargame';
import CampaignObjectives from '@/components/wargame/CampaignObjectives';
import HiddenObjectiveTracker from '@/components/wargame/HiddenObjectiveTracker';
import RandomEventBanner from '@/components/wargame/RandomEventBanner';
import DomainPanels from '@/components/wargame/DomainPanels';
import EscalationFlash from '@/components/wargame/EscalationFlash';
import EscalationMeter from '@/components/wargame/EscalationMeter';
import ForceReadout from '@/components/wargame/ForceReadout';
import MissionLoadingScreen from '@/components/wargame/MissionLoadingScreen';
import NuclearReleaseGate from '@/components/wargame/NuclearReleaseGate';
import SceneImagery from '@/components/wargame/SceneImagery';
import { WargameImagePollProvider } from '@/contexts/WargameImagePollContext';
import SituationPanel from '@/components/wargame/SituationPanel';
import ScenarioProvenance from '@/components/wargame/ScenarioProvenance';
import EnemyCommanderPanel from '@/components/wargame/EnemyCommanderPanel';
import AdvisorNotes from '@/components/wargame/AdvisorNotes';
import AdjudicationReveal from '@/components/wargame/AdjudicationReveal';
import TutorialOverlay from '@/components/wargame/TutorialOverlay';
import TurnLog from '@/components/wargame/TurnLog';
import WargameEscalation from '@/components/wargame/WargameEscalation';
import { isNuclearDomain } from '@/lib/wargame-domains';
import { isWargameTutorialDone } from '@/lib/wargame-tutorial';
import type { Choice } from '@/lib/wargame';
import { countryLabel } from '@/lib/wargame-ui';

type WargameState = ReturnType<typeof useWargame>;

interface WargameShellProps {
  wargame: WargameState;
  onExit: () => void;
  tutorialMode?: boolean;
}

type SidePanelTab = 'forces' | 'escalation' | 'log';

export default function WargameShell({
  wargame,
  onExit,
  tutorialMode: tutorialModeProp,
}: WargameShellProps) {
  const searchParams = useSearchParams();
  const tutorialFromUrl = searchParams.get('tutorial') === '1';
  const tutorialMode = tutorialModeProp ?? tutorialFromUrl;
  const {
    phase,
    sessionId,
    session,
    currentScene,
    briefingScene,
    priorEscalation,
    escalationFlashLevel,
    turnHistory,
    error,
    statusMessage,
    resolvePhaseLabel,
    mapPulseKey,
    resolvedState,
    decide,
    acknowledgeTurn,
    completeMissionBriefing,
    dismissEscalationFlash,
    reset,
    clearError,
    failedOrder,
    retryFailedOrder,
  } = wargame;

  const [sideTab, setSideTab] = useState<SidePanelTab>('forces');
  const [pendingNuclearChoice, setPendingNuclearChoice] = useState<Choice | null>(null);
  const [tutorialDismissed, setTutorialDismissed] = useState(false);
  const inputModality = useInputModality();
  const { phase: theaterPhase } = usePulseReveal(mapPulseKey);
  const tabMotionPhase = useTabMotion(sideTab);
  const [aarMotion, setAarMotion] = useState<'enter' | 'visible'>('enter');

  const scene = currentScene;
  const playerSide = session?.player_side || '';
  const intelligenceDyad = (resolvedState?.scenario_config?.countries as Array<{ iso_code?: string }> | undefined)
    ?.map((country) => country.iso_code)
    .filter((code): code is string => Boolean(code))
    .slice(0, 2)
    .join('-');
  const isResolving = phase === 'resolving';
  const resolveOverlay = useResolveOverlay(isResolving, statusMessage);
  const isBriefing = phase === 'mission_briefing' && !!briefingScene;
  const isComplete = phase === 'complete' && !!scene?.outcome;
  const showTheater =
    !!scene &&
    !!session &&
    !isResolving &&
    !isBriefing &&
    phase !== 'escalation_flash' &&
    phase !== 'starting';
  const decisionsDisabled =
    isResolving || isComplete || phase === 'starting' || !showTheater;
  const showTutorial =
    tutorialMode &&
    !tutorialDismissed &&
    !isWargameTutorialDone() &&
    showTheater &&
    !!scene &&
    scene.turn <= 3;

  useEffect(() => {
    if (isComplete) {
      setAarMotion('enter');
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setAarMotion('visible'));
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [isComplete]);

  const resolveOverlayInstant = isResolving && inputModality === 'keyboard';

  const handleChoice = useCallback(
    async (choiceId: string) => {
      const choice = scene?.choices.find((c) => c.id === choiceId);
      if (choice && isNuclearDomain(String(choice.domain))) {
        setPendingNuclearChoice(choice);
        return;
      }
      try {
        await decide({ choice_id: choiceId });
      } catch {
        // error surfaced via hook
      }
    },
    [decide, scene?.choices]
  );

  const handleConfirmNuclear = useCallback(async () => {
    if (!pendingNuclearChoice) return;
    try {
      await decide({
        choice_id: pendingNuclearChoice.id,
        nuclear_release_confirmed: true,
      });
    } catch {
      // error surfaced via hook
    } finally {
      setPendingNuclearChoice(null);
    }
  }, [decide, pendingNuclearChoice]);

  const handleFreetext = useCallback(
    async (text: string) => {
      if (phase === 'turn_ready') {
        acknowledgeTurn();
      }
      try {
        await decide({ freetext: text });
      } catch {
        // error surfaced via hook
      }
    },
    [acknowledgeTurn, decide, phase]
  );

  const handleExit = () => {
    reset();
    onExit();
  };

  if (phase === 'starting') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas font-mono text-body-sm text-body-mid">
        <div className="hud-panel px-8 py-6 text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-accent-sunset border-t-transparent" />
          <p className="text-accent-sunset">Opening theater…</p>
        </div>
      </div>
    );
  }

  if (!scene && !briefingScene) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center font-mono text-body-sm text-body-mid">
        Loading theater…
      </div>
    );
  }

  const displayScene = scene ?? briefingScene!;
  const mapCenter: [number, number] =
    displayScene.map.highlights[0]?.coords?.length === 2
      ? [displayScene.map.highlights[0].coords[0], displayScene.map.highlights[0].coords[1]]
      : [28.6, 77.2];

  const sideTabPanelId = `wargame-side-panel-${sideTab}`;

  return (
    <div className="relative min-h-screen bg-canvas text-body">
      <nav className="sr-only" aria-label="Skip to theater sections">
        <a href="#wargame-situation" className="skip-link">
          Skip to situation report
        </a>
        <a href="#wargame-map" className="skip-link">
          Skip to tactical map
        </a>
        <a href="#wargame-decisions" className="skip-link">
          Skip to decision deck
        </a>
      </nav>

      <WargameMotionOverlay
        open={isResolving}
        instant={resolveOverlayInstant}
        className="bg-canvas/75 backdrop-blur-sm"
        role="status"
        aria-label="Executing orders"
      >
        <div className="hud-panel wargame-modal-panel mx-auto max-w-md border border-accent-sunset/40 px-8 py-7 text-center">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-accent-sunset border-t-transparent" />
          <p className="font-mono text-[12px] uppercase tracking-caption-mono-sm text-accent-sunset">
            {resolveOverlay.phaseLabel}
          </p>
          <p className="mt-3 font-mono text-[12px] text-ink">{resolveOverlay.detail}</p>
          <p className="mt-2 text-[12px] hud-text-readable">
            {resolveOverlay.etaLabel
              ? `Estimated wait: ${resolveOverlay.etaLabel}`
              : 'First turn — timing your engine for future estimates'}
          </p>
        </div>
      </WargameMotionOverlay>

      <EscalationFlash
        open={
          phase === 'escalation_flash' &&
          !!escalationFlashLevel &&
          !!briefingScene &&
          !!sessionId
        }
        level={escalationFlashLevel ?? priorEscalation}
        priorLevel={priorEscalation}
        onDismiss={dismissEscalationFlash}
      />

      <MissionLoadingScreen
        open={
          (isBriefing && !!briefingScene && !!sessionId) ||
          (isResolving && !!displayScene && !!sessionId)
        }
        scene={briefingScene ?? displayScene}
        sessionId={sessionId ?? ''}
        playerSide={playerSide}
        onComplete={completeMissionBriefing}
        progressPhaseLabel={isResolving ? resolvePhaseLabel : null}
      />

      {showTheater ? (
        <div className="wargame-theater-reveal" {...motionDataAttr(theaterPhase)}>
          <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[1800px] flex-col gap-3 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <Eyebrow className="text-accent-sunset">KshetraNetra // Play</Eyebrow>
                <div
                  className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-caption-mono-sm"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <span className="text-ink">Turn {scene!.turn}</span>
                  <span className="hud-text-readable" aria-hidden>
                    ·
                  </span>
                  <span className="hud-text-readable">{scene!.sim_time}</span>
                  <span className="hud-text-readable" aria-hidden>
                    ·
                  </span>
                  <span className="text-accent-breeze">
                    {playerSide} — {countryLabel(playerSide)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <div data-tutorial="escalation">
                  <EscalationMeter level={scene!.escalation_level} maxLevel={scene!.ladder_state ? 16 : 10} compact />
                </div>
                <Button variant="outline-sm" type="button" onClick={handleExit}>
                  End war
                </Button>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-[1800px] space-y-4 px-3 py-4 sm:px-4">
            {error ? (
              <WargameAnimatedBanner
                visible
                className="rounded-sm border border-hostile/30 bg-canvas-soft p-3"
              >
                <WargameErrorBanner
                  error={error}
                  onRetry={failedOrder ? () => void retryFailedOrder() : clearError}
                />
              </WargameAnimatedBanner>
            ) : null}

            <WargameAnimatedBanner
              visible={!error && !!statusMessage && !isResolving}
              className="rounded-sm border border-accent-breeze/30 bg-accent-breeze/5 p-3 font-mono text-[11px] text-accent-breeze"
            >
              {statusMessage}
            </WargameAnimatedBanner>

            {scene!.llm_degradation?.degraded ? (
              <WargameAnimatedBanner visible className="p-0">
                <LLMDegradationBanner
                  degradation={scene!.llm_degradation}
                  onRetry={
                    scene!.choices.some((c) => c.id === 'c1' && c.label === 'Try again')
                      ? () => void handleChoice('c1')
                      : undefined
                  }
                  isRetrying={isResolving}
                />
              </WargameAnimatedBanner>
            ) : null}

            {resolvedState?.random_event ? (
              <RandomEventBanner event={resolvedState.random_event} />
            ) : null}

            <div data-tutorial="situation">
              <SituationPanel
                situation={scene!.situation}
                simTime={scene!.sim_time}
                turn={scene!.turn}
                activeDomains={scene!.active_domains}
              />
            </div>

            <ScenarioProvenance
              trigger={scene!.trigger}
              ladderState={scene!.ladder_state}
              dyad={intelligenceDyad}
            />

            {sessionId ? (
              <WargameImagePollProvider>
                <SceneImagery
                  sessionId={sessionId}
                  turn={scene!.turn}
                  visuals={scene!.visuals}
                  map={scene!.map}
                />
              </WargameImagePollProvider>
            ) : null}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
              <div className="order-2 flex min-h-[280px] flex-col gap-4 sm:min-h-[360px] xl:order-1">
                <section
                  id="wargame-map"
                  data-tutorial="map"
                  className="hud-panel flex min-h-[240px] flex-1 flex-col overflow-hidden sm:min-h-[320px]"
                  aria-label={`Tactical map, ${scene!.map.focus_region}`}
                >
                  <div className="border-b border-hairline px-4 py-2 font-mono text-[12px] uppercase tracking-caption-mono-sm hud-text-readable">
                    Tactical map · {scene!.map.focus_region}
                  </div>
                  <div className="relative min-h-[220px] flex-1">
                    <WargameMapPanel
                      center={mapCenter}
                      wargameMap={scene!.map}
                      highlightPulseKey={mapPulseKey}
                    />
                  </div>
                  {scene!.map.highlights.length > 0 ? (
                    <nav
                      aria-label="Map highlights list"
                      className="border-t border-hairline px-4 py-3"
                    >
                      <p className="font-mono text-[12px] uppercase tracking-caption-mono-sm hud-text-readable">
                        Theater highlights
                      </p>
                      <ul className="mt-2 space-y-1.5" role="list">
                        {scene!.map.highlights.map((h, index) => (
                          <li key={`${h.label}-${h.coords?.join(',') ?? ''}`}>
                            <button
                              type="button"
                              className="hud-focus-ring w-full rounded-sm border border-transparent px-2 py-1.5 text-left font-mono text-[12px] text-ink transition hover:border-accent-breeze/30 hover:bg-accent-breeze/5"
                              aria-label={`Highlight ${index + 1}: ${h.label}${h.why ? `. ${h.why}` : ''}`}
                            >
                              <span className="text-accent-breeze">{h.label}</span>
                              {h.why ? (
                                <span className="ml-2 hud-text-readable">{h.why}</span>
                              ) : null}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </nav>
                  ) : null}
                </section>

                <div className="hidden md:block">
                  <ForceReadout
                    forcesStatus={scene!.forces_status}
                    playerSide={playerSide}
                  />
                </div>
              </div>

              <div className="order-1 flex flex-col gap-4 xl:order-2">
                <div id="wargame-decisions" data-tutorial="decisions" className="wargame-decision-sticky">
                  <DecisionDeck
                    choices={scene!.choices}
                    allowFreetext={scene!.allow_freetext}
                    disabled={decisionsDisabled}
                    resolving={isResolving}
                    onSelectChoice={handleChoice}
                    onSubmitFreetext={handleFreetext}
                  />
                </div>

                <EnemyCommanderPanel assessment={scene!.red_commander_plan} />

                <AdvisorNotes note={scene!.analyst_note} />

                <AdjudicationReveal adjudication={scene!.adjudication} />

                <CampaignObjectives
                  scene={scene!}
                  playerSide={playerSide}
                  cumulativeScore={resolvedState?.cumulative_score ?? 0}
                />

                <HiddenObjectiveTracker
                  objective={resolvedState?.hidden_objective}
                  currentTurn={scene!.turn}
                  met={resolvedState?.hidden_objective_met}
                />

                <div className="hud-panel overflow-hidden">
                  <div
                    className="flex border-b border-hairline"
                    role="tablist"
                    aria-label="Theater side panel"
                  >
                    {(
                      [
                        ['forces', 'Forces'],
                        ['escalation', 'Escalation'],
                        ['log', 'Turn log'],
                      ] as const
                    ).map(([tab, label]) => (
                      <button
                        key={tab}
                        type="button"
                        role="tab"
                        id={`wargame-tab-${tab}`}
                        aria-selected={sideTab === tab}
                        aria-controls={sideTabPanelId}
                        data-tutorial={tab === 'log' ? 'turn-log' : undefined}
                        onClick={() => setSideTab(tab)}
                        className={`hud-focus-ring flex-1 py-2 font-mono text-[12px] uppercase tracking-caption-mono-sm transition ${
                          sideTab === tab
                            ? 'border-b-2 border-accent-sunset bg-canvas-soft text-accent-sunset'
                            : 'hud-text-readable hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div
                    id={sideTabPanelId}
                    role="tabpanel"
                    aria-labelledby={`wargame-tab-${sideTab}`}
                    className="max-h-[420px] overflow-y-auto p-3 sm:max-h-[480px]"
                  >
                    <div
                      key={sideTab}
                      className="wargame-tab-panel"
                      {...motionDataAttr(tabMotionPhase)}
                    >
                      {sideTab === 'forces' ? (
                        <ForceReadout
                          forcesStatus={scene!.forces_status}
                          playerSide={playerSide}
                        />
                      ) : null}
                      {sideTab === 'escalation' ? (
                        <WargameEscalation currentLevel={scene!.escalation_level} />
                      ) : null}
                      {sideTab === 'log' ? (
                        <TurnLog turns={turnHistory} playerSide={playerSide} />
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <DomainPanels scene={scene!} playerSide={playerSide} />

            {isComplete && scene!.outcome ? (
              <div className="wargame-aar-enter" data-motion={aarMotion}>
                <AfterActionReport
                  sessionId={sessionId!}
                  outcome={scene!.outcome}
                  finalScene={scene!}
                  turnHistory={turnHistory}
                  playerSide={playerSide}
                  cumulativeScore={resolvedState?.cumulative_score ?? scene!.score_delta}
                  decisiveFactors={resolvedState?.decisive_factors}
                  scenarioTitle={session?.title ?? resolvedState?.scenario_title}
                  resolvedState={resolvedState}
                  onNewWar={handleExit}
                />
              </div>
            ) : null}
          </div>

          <NuclearReleaseGate
            open={!!pendingNuclearChoice}
            choice={
              pendingNuclearChoice ?? {
                id: 'pending',
                label: '',
                domain: 'nuclear',
                risk: 'high',
                description: '',
              }
            }
            playerSide={playerSide}
            escalationLevel={scene!.escalation_level}
            onConfirm={() => void handleConfirmNuclear()}
            onCancel={() => setPendingNuclearChoice(null)}
          />

          {showTutorial ? (
            <TutorialOverlay
              active
              turn={scene!.turn}
              isResolving={isResolving}
              onDismiss={() => setTutorialDismissed(true)}
              onHighlightTab={(tab) => {
                if (tab === 'log') setSideTab('log');
              }}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
