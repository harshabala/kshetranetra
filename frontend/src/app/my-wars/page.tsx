'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import ApiErrorBanner from '@/components/ApiErrorBanner';
import PageWrapper from '@/components/PageWrapper';
import { Button, EmptyState, Eyebrow, PageSkeleton } from '@/components/ui';
import { ApiError } from '@/lib/api-errors';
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
              <span className="rounded-full border border-kn-info/30 bg-kn-info/10 px-2 py-0.5 font-mono text-[11px] tracking-caption-mono-sm text-kn-info">
                BRANCH
              </span>
            ) : null}
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[11px] tracking-caption-mono-sm ${
                session.status === 'active'
                  ? 'border-kn-friendly/30 bg-kn-friendly/10 text-kn-friendly'
                  : 'border-body-mid/30 bg-white/5 text-body-mid'
              }`}
            >
              {session.status.toUpperCase()}
            </span>
            {outcomeStyle ? (
              <span
                className={`rounded-full border px-2 py-0.5 font-mono text-[11px] tracking-caption-mono-sm ${outcomeStyle.border} bg-white/5 ${outcomeStyle.color}`}
              >
                {outcomeStyle.label.toUpperCase()}
              </span>
            ) : null}
          </div>
          <p className="mt-1 truncate font-sans text-body-md text-body">{title}</p>
          <p className="mt-1 font-mono text-[11px] text-body-mid">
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
  const [loadError, setLoadError] = useState<ApiError | null>(null);

  const loadSessions = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    listWargameSessions()
      .then((response) => setSessions(response.sessions))
      .catch((err) => {
        setSessions([]);
        const apiErr = err instanceof ApiError ? err : new ApiError(String(err), 'UNKNOWN', 0);
        setLoadError(apiErr);
        pushError({
          title: 'Could not load wars',
          message: apiErr.message,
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

      <ApiErrorBanner error={loadError} />

      {loading ? (
        <PageSkeleton rows={4} label="Loading wars" />
      ) : loadError ? (
        <EmptyState
          title="Could not load your wars"
          description={loadError.message}
          actionLabel="Try again"
          onAction={loadSessions}
        />
      ) : tree.length === 0 ? (
        <EmptyState
          title="No wars on record yet"
          description="Start a new theater from Play, then resume or replay campaigns here."
          actionLabel="Launch your first war"
          actionHref="/play"
        />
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