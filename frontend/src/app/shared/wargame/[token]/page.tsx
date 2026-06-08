'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import WargameReplayView from '@/components/wargame/WargameReplayView';
import { fetchSharedWargame } from '@/lib/api';
import type { SharedWargameResponse, WargameSessionSummary } from '@/lib/wargame';

export default function SharedWargamePage() {
  const { token } = useParams<{ token: string }>();
  const [payload, setPayload] = useState<SharedWargameResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSharedWargame(token)
      .then(setPayload)
      .catch(() => setError('Shared war not found or link is invalid.'));
  }, [token]);

  if (error) {
    return (
      <div className="min-h-screen bg-kn-bg flex items-center justify-center">
        <div className="text-center">
          <p className="text-kn-hostile font-mono text-sm mb-2">ACCESS DENIED</p>
          <p className="text-body text-sm">{error}</p>
          <Link href="/" className="block mt-4 text-kn-info font-mono text-xs hover:underline">
            RETURN HOME
          </Link>
        </div>
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="min-h-screen bg-kn-bg flex items-center justify-center">
        <p className="text-kn-highlight font-mono text-xs tracking-[3px] animate-pulse">
          LOADING SHARED WAR…
        </p>
      </div>
    );
  }

  const session: WargameSessionSummary = {
    id: `shared-${token}`,
    title: payload.title,
    scenario_title: payload.scenario_title,
    player_side: payload.player_side,
    status: payload.status,
    current_turn: payload.current_turn,
    parent_session_id: null,
    branch_from_turn_id: null,
    share_token: token,
    created_at: payload.turns[0]?.created_at ?? new Date().toISOString(),
    updated_at: payload.turns.at(-1)?.created_at ?? new Date().toISOString(),
  };

  return (
    <div className="min-h-screen bg-kn-bg text-body">
      <div className="border-b border-hairline px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span className="rounded-full border border-kn-hostile/30 bg-kn-hostile/10 px-3 py-1 font-mono text-[9px] tracking-caption-mono-sm text-kn-hostile">
            SHARED WAR REPLAY
          </span>
          <Link
            href="/"
            className="font-mono text-[10px] tracking-caption-mono-sm text-body-mid hover:text-kn-info transition-colors"
          >
            KSHETRANETRA
          </Link>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-6 py-8">
        <WargameReplayView session={session} turns={payload.turns} readOnly />
      </div>
    </div>
  );
}