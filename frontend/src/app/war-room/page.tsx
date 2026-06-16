'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import LiveSimulationWorkspace from '@/components/legacy/LiveSimulationWorkspace';

/**
 * War Room = The primary "New Scenario / Live Simulation" experience.
 * This is now the hero flow for launching real LLM-driven geopolitical simulations.
 *
 * Per user direction: This is the main entry point for "New scenario / war room".
 *
 * Supports ?prompt=... or ?initialPrompt=... for deep links from Nuclear domain
 * and other intel pages (sdd-2 integration points).
 */
function WarRoomContent() {
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get('prompt') || searchParams.get('initialPrompt') || '';

  return (
    <div className="min-h-screen bg-canvas">
      <div className="border-b border-hairline bg-canvas-soft px-4 py-3 text-center">
        <p className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-sunset">
          Advanced / legacy simulation
        </p>
        <p className="mt-1 font-sans text-body-sm text-body-mid">
          New commanders should start at{' '}
          <a href="/play" className="text-accent-breeze underline">
            Play
          </a>{' '}
          — the turn-based wargame is the primary product.
        </p>
      </div>
      <LiveSimulationWorkspace initialPrompt={initialPrompt} />
    </div>
  );
}

export default function WarRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-canvas flex items-center justify-center text-body-mid font-mono text-body-sm">
          Loading…
        </div>
      }
    >
      <WarRoomContent />
    </Suspense>
  );
}