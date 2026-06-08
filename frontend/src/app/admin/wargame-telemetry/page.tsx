'use client';

import React from 'react';
import { formatApiError } from '@/lib/api-errors';
import PageWrapper from '@/components/PageWrapper';
import { useApiData } from '@/hooks/useApiData';

interface WargameTelemetryEntry {
  session_id: string;
  event: string | null;
  turn: number | null;
  timestamp: string;
  llm_calls: number;
  estimated_llm_tokens: number;
  actual_llm_tokens: number | null;
  images_generated: number;
  videos_generated: number;
  llm_usd: number;
  image_usd: number;
  video_usd: number;
  estimated_usd: number;
  last_event: string | null;
  last_turn: number | null;
  player_side: string | null;
  status: string | null;
  title: string | null;
  user_email: string | null;
}

interface WargameTelemetryResponse {
  sessions: WargameTelemetryEntry[];
  total_estimated_usd: number;
}

const FALLBACK_DATA: WargameTelemetryResponse = {
  sessions: [],
  total_estimated_usd: 0,
};

function formatUsd(value: number): string {
  return `$${value.toFixed(4)}`;
}

function formatTimestamp(value: string): string {
  if (!value) return '—';
  return value.replace('T', ' ').slice(0, 19);
}

function shortId(sessionId: string): string {
  return sessionId.slice(0, 8);
}

export default function WargameTelemetryPage() {
  const { data, loading, error, apiError, isDemoData } = useApiData<WargameTelemetryResponse>(
    '/api/admin/wargame-telemetry',
    FALLBACK_DATA,
  );
  const telemetry = data ?? FALLBACK_DATA;

  return (
    <PageWrapper
      title="WARGAME TELEMETRY"
      subtitle="LLM · IMAGE · VIDEO COST TRACKING PER SESSION"
      isDemoData={isDemoData}
      error={apiError}
      stats={[
        { label: 'Sessions', value: String(telemetry.sessions.length), color: 'text-ink' },
        {
          label: 'Est. Total USD',
          value: formatUsd(telemetry.total_estimated_usd),
          color: 'text-accent-sunset',
        },
      ]}
    >
      <div className="mx-auto max-w-7xl space-y-6 pb-20">
        {loading && <div className="animate-pulse py-4 font-mono text-ink">LOADING_DATA...</div>}
        {error && (
          <div className="py-4 font-mono text-hostile">
            SYSTEM_ERROR: {formatApiError(error)}
          </div>
        )}

        <div className="overflow-x-auto border border-hairline bg-canvas">
          <table className="w-full min-w-[960px] border-collapse font-mono text-[10px]">
            <thead>
              <tr className="border-b border-hairline bg-canvas-soft/40 text-left uppercase tracking-caption-mono-sm text-body-mid">
                <th className="px-3 py-2">Session</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">Side</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Event</th>
                <th className="px-3 py-2">Turn</th>
                <th className="px-3 py-2">LLM</th>
                <th className="px-3 py-2">Est. tokens</th>
                <th className="px-3 py-2">Actual tokens</th>
                <th className="px-3 py-2">Images</th>
                <th className="px-3 py-2">Videos</th>
                <th className="px-3 py-2">LLM $</th>
                <th className="px-3 py-2">Img $</th>
                <th className="px-3 py-2">Vid $</th>
                <th className="px-3 py-2">Total $</th>
                <th className="px-3 py-2">Updated</th>
              </tr>
            </thead>
            <tbody>
              {telemetry.sessions.length === 0 ? (
                <tr>
                  <td colSpan={17} className="px-3 py-8 text-center text-body-mid">
                    No wargame telemetry recorded yet.
                  </td>
                </tr>
              ) : (
                telemetry.sessions.map((entry) => (
                  <tr
                    key={`${entry.session_id}-${entry.timestamp}`}
                    className="border-b border-hairline/60 text-ink hover:bg-canvas-soft/30"
                  >
                    <td className="px-3 py-2 text-accent-twilight">{shortId(entry.session_id)}</td>
                    <td className="px-3 py-2">{entry.title ?? '—'}</td>
                    <td className="px-3 py-2 text-body-mid">{entry.user_email ?? '—'}</td>
                    <td className="px-3 py-2">{entry.player_side ?? '—'}</td>
                    <td className="px-3 py-2">{entry.status ?? '—'}</td>
                    <td className="px-3 py-2 uppercase">{entry.event ?? entry.last_event ?? '—'}</td>
                    <td className="px-3 py-2">{entry.turn ?? entry.last_turn ?? '—'}</td>
                    <td className="px-3 py-2">{entry.llm_calls}</td>
                    <td className="px-3 py-2">{entry.estimated_llm_tokens}</td>
                    <td className="px-3 py-2">{entry.actual_llm_tokens ?? '—'}</td>
                    <td className="px-3 py-2">{entry.images_generated}</td>
                    <td className="px-3 py-2">{entry.videos_generated}</td>
                    <td className="px-3 py-2">{formatUsd(entry.llm_usd)}</td>
                    <td className="px-3 py-2">{formatUsd(entry.image_usd)}</td>
                    <td className="px-3 py-2">{formatUsd(entry.video_usd)}</td>
                    <td className="px-3 py-2 text-accent-sunset">{formatUsd(entry.estimated_usd)}</td>
                    <td className="px-3 py-2 text-body-mid">{formatTimestamp(entry.timestamp)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageWrapper>
  );
}