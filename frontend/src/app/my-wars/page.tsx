'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import PageWrapper from '@/components/PageWrapper';
import { Button, Eyebrow } from '@/components/ui';
import { useToasts } from '@/hooks/useToasts';
import { listWargameSessions } from '@/lib/api';
import type { WargameSessionSummary } from '@/lib/wargame';
import {
  buildSessionTree,
  sessionDisplayTitle,
  type WargameSessionNode,
} from '@/lib/wargame-sessions';
import { countryLabel, OUTCOME_STYLES } from '@/lib/wargame-ui';

function SessionRow({
  node,
  depth = 0,
  onReplay,
}: {
  node: WargameSessionNode;
  depth?: number;
  onReplay: (id: string) => void;
}) {
  const { session } = node;
  const title = sessionDisplayTitle(session);
  const isBranch = depth > 0;
  const outcomeStyle = session.outcome ? OUTCOME_STYLES[session.outcome] : null;

  return (
    <>
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-hairline bg-canvas-soft px-4 py-3"
        style={{ marginLeft: depth * 16 }}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {isBranch ? (
              <span className="rounded-full border border-kn-info/30 bg-kn-info/10 px-2 py-0.5 font-mono text-[8px] tracking-caption-mono-sm text-kn-info">
                BRANCH
              </span>
            ) : null}
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[8px] tracking-caption-mono-sm ${
                session.status === 'active'
                  ? 'border-kn-friendly/30 bg-kn-friendly/10 text-kn-friendly'
                  : 'border-body-mid/30 bg-white/5 text-body-mid'
              }`}
            >
              {session.status.toUpperCase()}
            </span>
            {outcomeStyle ? (
              <span
                className={`rounded-full border px-2 py-0.5 font-mono text-[8px] tracking-caption-mono-sm ${outcomeStyle.border} bg-white/5 ${outcomeStyle.color}`}
              >
                {outcomeStyle.label.toUpperCase()}
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate font-sans text-body-md text-body">{title}</p>
          <p className="mt-1 font-mono text-[10px] text-body-mid">
            {countryLabel(session.player_side)} · Turn {session.current_turn} ·{' '}
            {new Date(session.updated_at).toLocaleString()}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {session.status === 'active' ? (
            <Button href={`/play?session=${session.id}`} variant="primary">
              Resume
            </Button>
          ) : null}
          <Button type="button" variant="outline-sm" onClick={() => onReplay(session.id)}>
            Replay
          </Button>
        </div>
      </div>
      {node.children.map((child) => (
        <SessionRow key={child.session.id} node={child} depth={depth + 1} onReplay={onReplay} />
      ))}
    </>
  );
}

export default function MyWarsPage() {
  const router = useRouter();
  const { error: pushError } = useToasts();
  const [sessions, setSessions] = useState<WargameSessionSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = useCallback(() => {
    setLoading(true);
    listWargameSessions()
      .then((response) => setSessions(response.sessions))
      .catch((err) => {
        setSessions([]);
        pushError({
          title: 'Could not load wars',
          message: err instanceof Error ? err.message : 'Failed to fetch sessions',
          persistent: true,
        });
      })
      .finally(() => setLoading(false));
  }, [pushError]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const tree = useMemo(() => buildSessionTree(sessions), [sessions]);

  return (
    <PageWrapper
      title="My Wars"
      subtitle="Resume active theaters, replay completed campaigns, and branch alternate timelines."
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Eyebrow>Command history</Eyebrow>
        <Button href="/play" variant="primary">
          Start new war
        </Button>
      </div>

      {loading ? (
        <p className="font-mono text-xs tracking-[3px] text-body-mid animate-pulse">
          LOADING WARS…
        </p>
      ) : tree.length === 0 ? (
        <div className="rounded-sm border border-hairline bg-canvas-soft p-8 text-center">
          <p className="font-sans text-body-md text-body-mid">No wars on record yet.</p>
          <Button href="/play" variant="primary" className="mt-4">
            Launch your first war
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {tree.map((node) => (
            <SessionRow
              key={node.session.id}
              node={node}
              onReplay={(id) => router.push(`/my-wars/replay/${id}`)}
            />
          ))}
        </div>
      )}
    </PageWrapper>
  );
}