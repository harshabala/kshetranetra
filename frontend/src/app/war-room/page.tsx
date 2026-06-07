'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import LiveSimulationWorkspace from '@/components/LiveSimulationWorkspace';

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

  return <LiveSimulationWorkspace initialPrompt={initialPrompt} />;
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