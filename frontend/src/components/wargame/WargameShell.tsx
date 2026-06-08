'use client';

import { useCallback, useState } from 'react';
import { DynamicTacticalMap } from '@/lib/dynamic-heavy';
import { Button, Eyebrow } from '@/components/ui';
import type { useWargame } from '@/hooks/useWargame';
import DecisionDeck from '@/components/wargame/DecisionDeck';
import EscalationMeter from '@/components/wargame/EscalationMeter';
import ForceReadout from '@/components/wargame/ForceReadout';
import OutcomeCard from '@/components/wargame/OutcomeCard';
import SceneImagery from '@/components/wargame/SceneImagery';
import SituationPanel from '@/components/wargame/SituationPanel';
import TurnLog from '@/components/wargame/TurnLog';
import WargameEscalation from '@/components/wargame/WargameEscalation';
import { countryLabel } from '@/lib/wargame-ui';

type WargameState = ReturnType<typeof useWargame>;

interface WargameShellProps {
  wargame: WargameState;
  onExit: () => void;
}

type SidePanelTab = 'forces' | 'escalation' | 'log';

export default function WargameShell({ wargame, onExit }: WargameShellProps) {
  const {
    phase,
    sessionId,
    session,
    currentScene,
    turnHistory,
    error,
    decide,
    acknowledgeTurn,
    reset,
  } = wargame;

  const [sideTab, setSideTab] = useState<SidePanelTab>('forces');

  const scene = currentScene;
  const playerSide = session?.player_side || '';
  const isResolving = phase === 'resolving';
  const isComplete = phase === 'complete' && !!scene?.outcome;
  const decisionsDisabled =
    isResolving || isComplete || phase === 'starting' || phase === 'turn_ready';

  const handleChoice = useCallback(
    async (choiceId: string) => {
      try {
        await decide({ choice_id: choiceId });
      } catch {
        // error surfaced via hook
      }
    },
    [decide]
  );

  const handleFreetext = useCallback(
    async (text: string) => {
      try {
        await decide({ freetext: text });
      } catch {
        // error surfaced via hook
      }
    },
    [decide]
  );

  const handleExit = () => {
    reset();
    onExit();
  };

  if (!scene || !session) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center font-mono text-body-sm text-body-mid">
        Loading theater…
      </div>
    );
  }

  const mapCenter: [number, number] =
    scene.map.highlights[0]?.coords?.length === 2
      ? [scene.map.highlights[0].coords[0], scene.map.highlights[0].coords[1]]
      : [28.6, 77.2];

  return (
    <div className="min-h-screen bg-canvas text-body">
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1800px] flex-col gap-3 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <Eyebrow className="text-accent-sunset">KshetraNetra // Play</Eyebrow>
            <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-caption-mono-sm">
              <span className="text-ink">Turn {scene.turn}</span>
              <span className="text-body-mid">·</span>
              <span className="text-body-mid">{scene.sim_time}</span>
              <span className="text-body-mid">·</span>
              <span className="text-accent-breeze">
                {playerSide} — {countryLabel(playerSide)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            <EscalationMeter level={scene.escalation_level} compact />
            <Button variant="outline-sm" type="button" onClick={handleExit}>
              End war
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1800px] space-y-4 px-3 py-4 sm:px-4">
        {error ? (
          <div className="rounded-sm border border-hostile/30 bg-canvas-soft p-3 font-mono text-body-sm text-hostile">
            {error}
          </div>
        ) : null}

        {phase === 'turn_ready' ? (
          <div className="hud-panel flex flex-col gap-3 border border-accent-breeze/30 bg-accent-breeze/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-mono text-[11px] text-accent-breeze">
              New situation report received. Review the theater and issue your next orders.
            </p>
            <Button variant="outline-sm" type="button" onClick={acknowledgeTurn}>
              Acknowledge &amp; continue
            </Button>
          </div>
        ) : null}

        <SituationPanel
          situation={scene.situation}
          simTime={scene.sim_time}
          turn={scene.turn}
          activeDomains={scene.active_domains}
        />

        {sessionId ? (
          <SceneImagery
            sessionId={sessionId}
            turn={scene.turn}
            visuals={scene.visuals}
          />
        ) : null}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="flex min-h-[280px] flex-col gap-4 sm:min-h-[360px]">
            <section className="hud-panel flex min-h-[240px] flex-1 flex-col overflow-hidden sm:min-h-[320px]">
              <div className="border-b border-hairline px-4 py-2 font-mono text-[9px] uppercase tracking-caption-mono-sm text-body-mid">
                Tactical map · {scene.map.focus_region}
              </div>
              <div className="relative min-h-[220px] flex-1">
                <DynamicTacticalMap
                  events={[]}
                  center={mapCenter}
                  wargameMap={scene.map}
                  wargameMode
                />
              </div>
            </section>

            <div className="hidden md:block">
              <ForceReadout
                forcesStatus={scene.forces_status}
                playerSide={playerSide}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <DecisionDeck
              choices={scene.choices}
              allowFreetext={scene.allow_freetext}
              disabled={decisionsDisabled}
              resolving={isResolving}
              onSelectChoice={handleChoice}
              onSubmitFreetext={handleFreetext}
            />

            <div className="hud-panel overflow-hidden">
              <div className="flex border-b border-hairline">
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
                    onClick={() => setSideTab(tab)}
                    className={`flex-1 py-2 font-mono text-[9px] uppercase tracking-caption-mono-sm transition ${
                      sideTab === tab
                        ? 'border-b-2 border-accent-sunset bg-canvas-soft text-accent-sunset'
                        : 'text-body-mid hover:text-ink'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="max-h-[420px] overflow-y-auto p-3 sm:max-h-[480px]">
                {sideTab === 'forces' ? (
                  <ForceReadout
                    forcesStatus={scene.forces_status}
                    playerSide={playerSide}
                  />
                ) : null}
                {sideTab === 'escalation' ? (
                  <WargameEscalation currentLevel={scene.escalation_level} />
                ) : null}
                {sideTab === 'log' ? (
                  <TurnLog turns={turnHistory} playerSide={playerSide} />
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {isComplete && scene.outcome ? (
          <OutcomeCard
            outcome={scene.outcome}
            scoreDelta={scene.score_delta}
            situation={scene.situation}
            onNewWar={handleExit}
          />
        ) : null}
      </div>
    </div>
  );
}