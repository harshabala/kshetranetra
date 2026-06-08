'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import WargameReplayView from '@/components/wargame/WargameReplayView';
import { Button } from '@/components/ui';
import { getWargame, listWargameSessions } from '@/lib/api';
import type { WargameSessionSummary } from '@/lib/wargame';

export default function WargameReplayPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();
  const [session, setSession] = useState<WargameSessionSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const list = await listWargameSessions();
        const summary = list.sessions.find((item) => item.id === sessionId);
        if (summary) {
          if (!cancelled) setSession(summary);
          return;
        }
        const detail = await getWargame(sessionId);
        if (!cancelled) {
          setSession({
            id: detail.session.id,
            title: detail.session.title ?? null,
            scenario_title: detail.resolved_state?.scenario_title ?? null,
            player_side: detail.session.player_side,
            status: detail.session.status,
            current_turn: detail.session.current_turn,
            parent_session_id: detail.session.parent_session_id ?? null,
            branch_from_turn_id: detail.session.branch_from_turn_id ?? null,
            share_token: detail.session.share_token ?? null,
            created_at: detail.session.created_at,
            updated_at: detail.session.updated_at,
          });
        }
      } catch {
        if (!cancelled) setError('War not found or access denied.');
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (error) {
    return (
      <PageWrapper title="Replay" subtitle="War timeline">
        <div className="rounded-sm border border-hairline bg-canvas-soft p-8 text-center">
          <p className="font-mono text-sm text-hostile">{error}</p>
          <Button href="/my-wars" variant="outline-sm" className="mt-4">
            Back to My Wars
          </Button>
        </div>
      </PageWrapper>
    );
  }

  if (!session) {
    return (
      <PageWrapper title="Replay" subtitle="War timeline">
        <p className="font-mono text-xs tracking-[3px] text-body-mid animate-pulse">
          LOADING REPLAY…
        </p>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper title="Replay" subtitle="Step through each turn of your campaign.">
      <div className="mb-4">
        <Button href="/my-wars" variant="outline-sm">
          ← My Wars
        </Button>
      </div>
      <WargameReplayView
        session={session}
        onBranch={(newSessionId) => router.push(`/play?session=${newSessionId}`)}
      />
    </PageWrapper>
  );
}