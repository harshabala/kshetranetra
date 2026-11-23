'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Eyebrow } from '@/components/ui';
import { useNotificationStore } from '@/hooks/useNotifications';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import {
  fetchWargameRecapVideo,
  getWargameRecapEstimate,
  getWargameRecapStatus,
  requestWargameRecap,
  shareWargame,
  wargameRecapVideoPath,
} from '@/lib/api';
import type { WargameRecapStatusResponse } from '@/lib/wargame';

interface WargameRecapProps {
  sessionId: string;
  turnCount: number;
  scenarioTitle?: string;
}

const POLL_MS = 3000;

function formatDuration(seconds: number): string {
  if (seconds < 60) return `~${seconds}s`;
  const mins = Math.ceil(seconds / 60);
  return `~${mins} min`;
}

function formatCost(usd: number): string {
  if (usd <= 0) return 'Free (mock provider)';
  return `~$${usd.toFixed(2)}`;
}

function isGenerating(status: string): boolean {
  return status === 'queued' || status === 'generating_clips' || status === 'stitching';
}

export default function WargameRecap({
  sessionId,
  turnCount,
  scenarioTitle,
}: WargameRecapProps) {
  const [estimate, setEstimate] = useState<{
    clip_count: number;
    estimated_usd: number;
    estimated_seconds: number;
    provider: string;
  } | null>(null);
  const [recapStatus, setRecapStatus] = useState<WargameRecapStatusResponse | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [optIn, setOptIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const notifiedRef = useRef(false);
  const { addNotification } = useNotificationStore();
  const { notify } = usePushNotifications();

  const loadEstimate = useCallback(async () => {
    try {
      const data = await getWargameRecapEstimate(sessionId);
      setEstimate({
        clip_count: data.clip_count,
        estimated_usd: data.estimated_usd,
        estimated_seconds: data.estimated_seconds,
        provider: data.provider,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load recap estimate');
    }
  }, [sessionId]);

  const refreshStatus = useCallback(async () => {
    const status = await getWargameRecapStatus(sessionId);
    setRecapStatus(status);
    return status;
  }, [sessionId]);

  const loadVideo = useCallback(async () => {
    const blob = await fetchWargameRecapVideo(sessionId);
    const url = URL.createObjectURL(blob);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
  }, [sessionId]);

  useEffect(() => {
    void loadEstimate();
    void refreshStatus();
  }, [loadEstimate, refreshStatus]);

  useEffect(() => {
    if (!recapStatus || recapStatus.status !== 'ready' || videoUrl) return;
    void loadVideo().catch(() => {
      setError('Recap video failed to load');
    });
  }, [recapStatus, videoUrl, loadVideo]);

  useEffect(() => {
    if (!recapStatus || !isGenerating(recapStatus.status)) return;

    const timer = window.setInterval(() => {
      void refreshStatus();
    }, POLL_MS);

    return () => window.clearInterval(timer);
  }, [recapStatus, refreshStatus]);

  useEffect(() => {
    if (!recapStatus || recapStatus.status !== 'ready' || notifiedRef.current) return;
    notifiedRef.current = true;
    const title = 'Cinematic recap ready';
    const message = scenarioTitle
      ? `${scenarioTitle} — your war reel is ready to watch.`
      : 'Your war reel is ready to watch.';
    addNotification({ type: 'success', title, message });
    notify(title, message);
  }, [recapStatus, scenarioTitle, addNotification, notify]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const handleGenerate = async () => {
    if (!optIn) return;
    setLoading(true);
    setError(null);
    try {
      const response = await requestWargameRecap(sessionId);
      setRecapStatus(response.recap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start recap generation');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    const href = videoUrl ?? wargameRecapVideoPath(sessionId);
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = `kshetranetra-recap-${sessionId.slice(0, 8)}.mp4`;
    anchor.click();
  };

  const handleShare = async () => {
    const response = await shareWargame(sessionId);
    const shareUrl = `${window.location.origin}${response.share_url}`;
    if (navigator.share) {
      await navigator.share({
        title: 'KshetraNetra war recap',
        text: scenarioTitle ?? 'Watch my war unfold',
        url: shareUrl,
      });
      return;
    }
    await navigator.clipboard.writeText(shareUrl);
    addNotification({
      type: 'info',
      title: 'Link copied',
      message: 'Public share link copied to clipboard.',
    });
  };

  const status = recapStatus?.status ?? 'idle';
  const showPlayer = status === 'ready' && videoUrl;
  const showProgress = isGenerating(status);

  return (
    <section className="mt-6 rounded-sm border border-hairline bg-canvas-soft p-4 sm:p-5">
      <Eyebrow className="text-accent-breeze">Cinematic recap</Eyebrow>
      <h4 className="mt-2 font-sans text-body-lg text-ink">Watch your war unfold</h4>
      <p className="mt-2 font-mono text-[11px] leading-relaxed text-body-mid">
        AI-generated broadcast-style clips from each turn&apos;s <code>video_prompt</code>, stitched
        into a 30–60s reel. Opt-in only — generation runs in the background and does not block play.
      </p>

      {estimate ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-sm border border-hairline bg-canvas px-3 py-2">
            <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
              Clips
            </p>
            <p className="mt-1 font-mono text-sm text-ink">
              {estimate.clip_count} / {turnCount} turns
            </p>
          </div>
          <div className="rounded-sm border border-hairline bg-canvas px-3 py-2">
            <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
              Est. cost
            </p>
            <p className="mt-1 font-mono text-sm text-ink">
              {formatCost(estimate.estimated_usd)}
            </p>
          </div>
          <div className="rounded-sm border border-hairline bg-canvas px-3 py-2">
            <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-body-mid">
              Est. time
            </p>
            <p className="mt-1 font-mono text-sm text-ink">
              {formatDuration(estimate.estimated_seconds)}
            </p>
          </div>
        </div>
      ) : null}

      {showPlayer ? (
        <div className="mt-4 overflow-hidden rounded-sm border border-hairline">
          <video
            src={videoUrl}
            controls
            playsInline
            className="aspect-video w-full bg-canvas"
          />
          <div className="flex flex-wrap gap-2 border-t border-hairline p-3">
            <Button variant="outline-sm" type="button" onClick={handleDownload}>
              Download
            </Button>
            <Button variant="outline-sm" type="button" onClick={() => void handleShare()}>
              Share
            </Button>
          </div>
        </div>
      ) : null}

      {showProgress ? (
        <div className="mt-4 rounded-sm border border-accent-breeze/30 bg-canvas px-4 py-3">
          <p className="font-mono text-[11px] text-accent-breeze">
            Generating recap… {recapStatus?.clips_ready ?? 0}/{recapStatus?.clip_count ?? '?'} clips
          </p>
          <p className="mt-1 font-mono text-[11px] text-body-mid">
            Status: {status.replace(/_/g, ' ')} · Provider: {recapStatus?.provider ?? estimate?.provider}
          </p>
        </div>
      ) : null}

      {status === 'failed' || status === 'rate_limited' ? (
        <p className="mt-4 font-mono text-[11px] text-hostile">
          {recapStatus?.error ?? 'Recap generation failed. You can try again.'}
        </p>
      ) : null}

      {error ? (
        <p className="mt-4 font-mono text-[11px] text-hostile">{error}</p>
      ) : null}

      {!showPlayer && !showProgress ? (
        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-sm border border-hairline bg-canvas px-3 py-3">
            <input
              type="checkbox"
              checked={optIn}
              onChange={(event) => setOptIn(event.target.checked)}
              className="mt-0.5"
            />
            <span className="font-mono text-[11px] leading-relaxed text-body-mid">
              I understand this uses AI video generation ({estimate?.provider ?? 'mock'}), may incur
              cost, and runs asynchronously. Rate-limited to a few recaps per day.
            </span>
          </label>
          <Button
            variant="primary"
            type="button"
            disabled={!optIn || loading || status === 'ready'}
            onClick={() => void handleGenerate()}
          >
            {loading ? 'Starting…' : 'Generate cinematic recap'}
          </Button>
        </div>
      ) : null}
    </section>
  );
}