'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import EscalationMeter from '@/components/wargame/EscalationMeter';
import ForceReadout from '@/components/wargame/ForceReadout';
import SituationPanel from '@/components/wargame/SituationPanel';
import TurnLog from '@/components/wargame/TurnLog';
import WargameMapPanel from '@/components/wargame/WargameMapPanel';
import TimelineScrubber from '@/components/TimelineScrubber';
import { Button, Eyebrow } from '@/components/ui';
import { useToasts } from '@/hooks/useToasts';
import { branchWargame, getWargameTurns, shareWargame } from '@/lib/api';
import type { GameTurnRecord, WargameSessionSummary } from '@/lib/wargame';
import { sessionDisplayTitle } from '@/lib/wargame-sessions';
import { countryLabel } from '@/lib/wargame-ui';

interface WargameReplayViewProps {
  session: WargameSessionSummary;
  turns?: GameTurnRecord[];
  readOnly?: boolean;
  onBranch?: (newSessionId: string) => void;
}

export default function WargameReplayView({
  session,
  turns: initialTurns,
  readOnly = false,
  onBranch,
}: WargameReplayViewProps) {
  const { success, error: pushError } = useToasts();
  const [turns, setTurns] = useState<GameTurnRecord[]>(initialTurns ?? []);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(!initialTurns);
  const [branching, setBranching] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(
    session.share_token ? `/shared/wargame/${session.share_token}` : null
  );

  useEffect(() => {
    if (initialTurns) {
      setTurns(initialTurns);
      setLoading(false);
      return;
    }
    setLoading(true);
    getWargameTurns(session.id)
      .then((response) => {
        setTurns(response.turns);
        setStep(Math.max(0, response.turns.length - 1));
      })
      .catch(() => setTurns([]))
      .finally(() => setLoading(false));
  }, [initialTurns, session.id]);

  const currentTurn = turns[step] ?? null;
  const scene = currentTurn?.scene ?? null;
  const mapCenter = useMemo<[number, number]>(() => {
    const highlight = scene?.map.highlights[0];
    if (!highlight) return [20, 0];
    return [highlight.coords[0], highlight.coords[1]];
  }, [scene]);

  const handleBranch = useCallback(async () => {
    if (!currentTurn || readOnly) return;
    setBranching(true);
    try {
      const response = await branchWargame(session.id, { turn_id: currentTurn.id });
      success({
        title: 'Timeline branched',
        message: 'A new war opens from this turn. Resume play when ready.',
      });
      onBranch?.(response.session_id);
    } catch (err) {
      pushError({
        title: 'Branch failed',
        message: err instanceof Error ? err.message : 'Could not branch from this turn',
        persistent: true,
      });
    } finally {
      setBranching(false);
    }
  }, [currentTurn, onBranch, pushError, readOnly, session.id, success]);

  const handleShare = useCallback(async () => {
    if (readOnly) return;
    setSharing(true);
    try {
      const response = await shareWargame(session.id);
      setShareUrl(response.share_url);
      const absolute =
        typeof window !== 'undefined'
          ? `${window.location.origin}${response.share_url}`
          : response.share_url;
      await navigator.clipboard.writeText(absolute);
      success({
        title: 'Share link copied',
        message: 'Anyone with the link can replay this war read-only.',
      });
    } catch (err) {
      pushError({
        title: 'Share failed',
        message: err instanceof Error ? err.message : 'Could not create share link',
        persistent: true,
      });
    } finally {
      setSharing(false);
    }
  }, [pushError, readOnly, session.id, success]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="font-mono text-xs tracking-[3px] text-body-mid animate-pulse">
          LOADING REPLAY…
        </p>
      </div>
    );
  }

  if (!scene || turns.length === 0) {
    return (
      <div className="rounded-sm border border-hairline bg-canvas-soft p-6 text-center">
        <p className="font-mono text-sm text-body-mid">No turns recorded for this war.</p>
        <Link href="/my-wars" className="mt-4 inline-block font-mono text-xs text-kn-info hover:underline">
          Back to My Wars
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Eyebrow>Replay</Eyebrow>
          <h1 className="mt-1 font-sans text-display-xs tracking-display-sm text-body">
            {sessionDisplayTitle(session)}
          </h1>
          <p className="mt-2 font-mono text-[10px] text-body-mid">
            {countryLabel(session.player_side)} · Turn {scene.turn} · Escalation {scene.escalation_level}/10
            {session.status === 'complete' ? ' · Complete' : ' · Active'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!readOnly && session.status === 'active' ? (
            <Button href={`/play?session=${session.id}`} variant="primary">
              Resume war
            </Button>
          ) : null}
          {!readOnly ? (
            <>
              <Button
                type="button"
                variant="outline-sm"
                disabled={branching}
                onClick={() => void handleBranch()}
              >
                {branching ? 'Branching…' : 'Branch from here'}
              </Button>
              <Button
                type="button"
                variant="outline-sm"
                disabled={sharing}
                onClick={() => void handleShare()}
              >
                {sharing ? 'Sharing…' : shareUrl ? 'Copy share link' : 'Share replay'}
              </Button>
            </>
          ) : null}
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="space-y-4">
          <div className="hud-panel min-h-[280px] overflow-hidden">
            <WargameMapPanel
              center={mapCenter}
              wargameMap={scene.map}
              highlightPulseKey={step}
            />
          </div>
          <SituationPanel
            situation={scene.situation}
            simTime={scene.sim_time}
            turn={scene.turn}
            activeDomains={scene.active_domains.map(String)}
          />
        </div>

        <div className="space-y-4">
          <EscalationMeter level={scene.escalation_level} />
          <ForceReadout
            forcesStatus={scene.forces_status}
            playerSide={session.player_side}
          />
          <div className="hud-panel max-h-[320px] overflow-y-auto p-4">
            <TurnLog turns={turns.slice(0, step + 1)} playerSide={session.player_side} />
          </div>
        </div>
      </div>

      <TimelineScrubber
        currentStep={step}
        totalSteps={turns.length}
        onStepChange={setStep}
      />
    </div>
  );
}