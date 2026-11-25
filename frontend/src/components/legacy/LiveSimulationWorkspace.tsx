'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useSimulation } from '@/hooks/useSimulation';
import { useSimulationStream } from '@/hooks/useSimulationStream';
import EnrichmentLoader from '@/components/EnrichmentLoader';
import MissionBriefing from '@/components/MissionBriefing';
import SimulationPhaseProgress from '@/components/SimulationPhaseProgress';
import { DynamicTacticalMap } from '@/lib/dynamic-heavy';
import ChatPanel from '@/components/ChatPanel';
import { Button, Card, CardDescription, Eyebrow, SectionHeader } from '@/components/ui';
import { knClasses } from '@/lib/design-tokens';
import SimulationHistoryPanel from '@/components/SimulationHistoryPanel';
import { 
  createScenario, 
  cloneScenario, 
  fetchRuns, 
  sendChatToRun, 
  downloadReport,
  getLLMSettings,
} from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { AuthManager } from '@/lib/auth';
import { log } from '@/lib/logger';
import type { ForceMovementUpdate, SimulationRunProfile, WSMessage, Run, ChatReply } from '@/lib/types';

interface LiveSimulationWorkspaceProps {
  initialPrompt?: string;
}

/**
 * QuickPromptChips — tiny presentational helper extracted solely to improve
 * readability of the hero prompt section in this orchestrator.
 * Pure UI; no logic beyond rendering + calling onSelect.
 */
function QuickPromptChips({
  prompts,
  onSelect,
  disabled = false,
}: {
  prompts: string[];
  onSelect: (p: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {prompts.map((p, i) => (
        <Button
          key={i}
          type="button"
          variant="outline-sm"
          onClick={() => onSelect(p)}
          className="text-left text-caption-mono-sm normal-case tracking-normal"
          disabled={disabled}
        >
          {p.length > 72 ? p.slice(0, 69) + '…' : p}
        </Button>
      ))}
    </div>
  );
}

/**
 * AuthGate — small presentational component for the unauthenticated state.
 * Extracted to keep the main orchestrator focused on flow coordination.
 */
function AuthGate({ devGuestMode, onGuest }: { devGuestMode: boolean; onGuest: () => void }) {
  return (
    <div className="max-w-3xl mx-auto px-6 pt-20 pb-16 text-center">
      <Card padding="2xl" className="border-hostile/40">
        <SectionHeader
          eyebrow="Access denied"
          title="War Room requires authentication"
          subtitle="Live simulation launches the full LLM pipeline (parser → world state → runner). All operations are scoped to your secure session."
          eyebrowClassName="text-hostile mb-3"
          titleClassName="font-sans text-display-md font-normal tracking-display-md text-ink"
          subtitleClassName="font-sans text-body-lg text-body-mid mt-4 max-w-md mx-auto"
        />
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Button href="/login?next=/war-room">Sign in to launch</Button>
          <Button variant="outline" href="/register?next=/war-room">
            Create secure account
          </Button>
        </div>
        {devGuestMode && (
          <Button type="button" variant="outline" onClick={onGuest} className="mt-4 text-accent-sunset">
            Continue as guest
          </Button>
        )}
        <p className="mt-6 font-mono text-caption-mono-sm text-body-mid">
          Guest mode issues a local dev session. Configure your LLM key in Settings to launch live simulations.
        </p>
      </Card>
    </div>
  );
}

/**
 * PromptHero — presentational section for the initial prompt input (idle state).
 * Contains the hero copy, textarea, QuickPromptChips, CTA and error display.
 */
function PromptHero({
  prompt,
  setPrompt,
  isCreating,
  error,
  showToast,
  launchSimulation,
  isSimulationEngineReady,
  isGuest,
}: {
  prompt: string;
  setPrompt: (p: string) => void;
  isCreating: boolean;
  error: string | null;
  showToast: (msg: string, kind?: 'success' | 'error' | 'info', ms?: number) => void;
  launchSimulation: () => void;
  isSimulationEngineReady: boolean;
  isGuest: boolean;
}) {
  const QUICK_PROMPTS = [
    "China initiates a naval blockade of Taiwan. US Pacific Fleet intervenes; Japan declares emergency.",
    "India-Pakistan escalation over Kashmir — limited strikes, international mediation attempt.",
    "Arctic resource conflict: Russia, China, and NATO members contest new shipping lanes.",
    "Iran closes Strait of Hormuz after proxy clash; global energy markets spike.",
  ];

  return (
    <div className="max-w-4xl mx-auto px-6 pt-10 pb-12">
      <div className="text-center mb-8">
        <SectionHeader
          eyebrow="Classified // Simulation theater"
          title="Describe the conflict."
          subtitle="The engine will parse intent, build the world state from live intelligence, and run a step-by-step simulation on the tactical map with analyst chat."
          eyebrowClassName="text-accent-sunset mb-3"
          titleClassName="font-sans text-display-lg font-normal tracking-display-lg text-ink"
          subtitleClassName="font-sans text-body-lg text-body-mid mt-4 max-w-xl mx-auto"
        />
      </div>

      <Card padding="xl">
        <textarea
          aria-label="Simulation scenario prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. China initiates a naval blockade of Taiwan. The US Pacific Fleet moves to intervene, while Japan declares a state of emergency."
          className={`${knClasses.input} h-32 resize-y text-body-lg`}
          disabled={isCreating}
        />

        <QuickPromptChips
          prompts={QUICK_PROMPTS}
          onSelect={(p) => { setPrompt(p); showToast('Prompt loaded. Press Launch or ⌘⏎', 'info', 1200); }}
          disabled={isCreating}
        />

        <div className="mt-4 flex items-center justify-between">
          <Eyebrow className="text-caption-mono-sm text-body-mid normal-case tracking-normal">
            ⌘ + Enter to launch • Esc / ⌘R to reset
          </Eyebrow>
          <Button variant="primary" onClick={launchSimulation} disabled={isCreating || !prompt.trim()}>
            {isCreating ? 'Initializing theater…' : 'Launch live simulation'}
          </Button>
        </div>

        {isGuest && (
          <Card padding="md" className="mt-4 border-accent-sunset/30 bg-canvas-soft">
            <CardDescription className="text-accent-sunset">Guest mode</CardDescription>
            <p className="mt-1 text-body-sm text-body-mid">
              {isSimulationEngineReady
                ? 'LLM engine is ready. You can launch live simulations from this session.'
                : 'Configure a valid LLM API key in Settings before launching a live simulation.'}
            </p>
            {!isSimulationEngineReady && (
              <Button variant="outline-sm" href="/settings/llm" className="mt-2 text-accent-sunset">
                Open LLM settings
              </Button>
            )}
          </Card>
        )}

        {!isSimulationEngineReady && (
          <Card padding="md" className="mt-4 bg-canvas-soft">
            <div className="flex items-start gap-3">
              <span className="text-accent-sunset mt-0.5">⚡</span>
              <div className="flex-1">
                <CardDescription className="text-accent-sunset">Simulation engine not configured yet</CardDescription>
                <p className="mt-1 text-body-sm text-body-mid">
                  The full live experience (enrichment → tactical map → AI analyst + forking) requires a Claude or OpenAI key.
                  Everything else is fully built and ready.
                </p>
                <Button variant="outline-sm" href="/settings/llm" className="mt-2 text-accent-sunset">
                  Configure simulation engine
                </Button>
              </div>
            </div>
          </Card>
        )}

        {error && (
          <div className="mt-4 rounded-sm border border-hostile/30 bg-canvas-soft p-3 font-mono text-body-sm text-hostile">
            {error}
          </div>
        )}
      </Card>

      <div className="mt-8 text-center font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
        Real-time • Forkable from chat • PDF / HTML replay export • Tactical map + analyst channel
        <br />
        <span className="text-accent-sunset/70 normal-case tracking-normal">
          Requires a valid LLM key — configure in Settings → Simulation Engine
        </span>
      </div>
    </div>
  );
}

/**
 * LivePhaseRenderer — the core live simulation view (enrichment → briefing → map+chat+controls + states).
 * Extracted as a co-located presentational/logical section so the main orchestrator stays thin.
 */
function LivePhaseRenderer({
  prompt,
  sim,
  effectiveRunId,
  isConnected,
  reconnecting,
  showEnrichment,
  showBriefing,
  showSimulation,
  eventsForMap,
  chatMessages,
  outcomeSummary,
  resetToPrompt,
  handleFork,
  handleExport,
  handleChatSend,
  send,
  handleStartSimulation,
  movementUpdates,
  simError,
  onTryAgain,
}: {
  prompt: string;
  sim: any; // useSimulation return shape
  effectiveRunId: string | null;
  isConnected: boolean;
  reconnecting: boolean;
  showEnrichment: any;
  showBriefing: any;
  showSimulation: any;
  eventsForMap: any[];
  chatMessages: any[];
  outcomeSummary: Record<string, unknown> | null;
  resetToPrompt: () => void;
  handleFork: () => void;
  handleExport: (kind: 'pdf' | 'replay') => void;
  handleChatSend: (text: string) => void;
  send: (data: Record<string, unknown>) => void;
  handleStartSimulation: (profile: SimulationRunProfile) => void;
  movementUpdates: ForceMovementUpdate[];
  simError: string | null;
  onTryAgain: () => void;
}) {
  const [rightPanelTab, setRightPanelTab] = useState<'chat' | 'history'>('chat');

  return (
    <div className="max-w-[1600px] mx-auto px-4 pb-12">
      <div className="mb-4 flex items-center justify-between border-b border-hairline px-2 py-3 font-mono text-body-sm">
        <div className="flex items-center gap-3 text-body-mid">
          <Eyebrow className="text-accent-sunset">Operational theater</Eyebrow>
          <span className="text-body">{prompt.slice(0, 92)}{prompt.length > 92 ? '…' : ''}</span>
        </div>
        <div className="flex items-center gap-4 text-body-mid">
          <span>Step {sim.events.length}</span>
          <span className={sim.phase === 'complete' ? 'text-accent-breeze' : ''}>{sim.phase}</span>
          {!isConnected && reconnecting && <span className="text-accent-sunset">WS reconnecting…</span>}
          {!isConnected && !reconnecting && <span className="text-hostile">WS disconnected</span>}
        </div>
      </div>

      <SimulationPhaseProgress
        phase={sim.phase}
        enrichmentStep={sim.enrichmentSteps?.length ?? 0}
        eventCount={sim.events.length}
      />

      {/* Enrichment Phase — full immersive loader */}
      {showEnrichment && (
        <EnrichmentLoader steps={sim.enrichmentSteps} />
      )}

      {/* Briefing Phase — with tempo/intensity (production ready) */}
      {showBriefing && sim.briefing && (
        <MissionBriefing
          config={sim.briefing.config as any}
          worldState={sim.briefing.world_state as any}
          onStart={handleStartSimulation}
        />
      )}

      {/* Active Simulation + Chat + Map — the hero live experience */}
      {showSimulation && (
        <div className="pt-2">
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4 h-[calc(100vh-210px)] min-h-[620px]">
            <Card padding="none" className="flex flex-col overflow-hidden bg-canvas">
              <div className="flex items-center justify-between border-b border-hairline px-4 py-2 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid">
                <span>Tactical map • Backend layers + drawings + heatmap</span>
                <span>{effectiveRunId ? `Run:${effectiveRunId.slice(0, 8)}` : 'Awaiting run id'}</span>
              </div>
              <div className="flex-1">
                <DynamicTacticalMap
                  events={eventsForMap}
                  runId={effectiveRunId}
                  currentStep={sim.events.length}
                  allSteps={sim.events as any}
                  liveMode={sim.phase === 'simulating'}
                  movementUpdates={movementUpdates}
                />
              </div>
            </Card>

            <div className="flex flex-col gap-4">
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex overflow-hidden rounded-t-sm border border-hairline bg-canvas-soft">
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('chat')}
                    className={`flex-1 py-2 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm transition ${
                      rightPanelTab === 'chat'
                        ? 'border-b-2 border-ink bg-canvas-mid text-accent-sunset'
                        : 'text-body-mid'
                    }`}
                  >
                    Chat
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('history')}
                    className={`flex-1 py-2 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm transition ${
                      rightPanelTab === 'history'
                        ? 'border-b-2 border-ink bg-canvas-mid text-accent-sunset'
                        : 'text-body-mid'
                    }`}
                  >
                    History
                  </button>
                </div>
                <div className="min-h-0 flex-1">
                  {rightPanelTab === 'chat' ? (
                    <ChatPanel
                      messages={chatMessages}
                      onSend={handleChatSend}
                      disabled={!effectiveRunId || sim.phase !== 'simulating'}
                    />
                  ) : (
                    <SimulationHistoryPanel />
                  )}
                </div>
              </div>

              <Card padding="md" className="space-y-2.5 text-body-sm">
                <Eyebrow className="pb-1 text-body-mid">Session controls</Eyebrow>
                <div className="flex gap-2">
                  <Button
                    variant="outline-sm"
                    onClick={() => send({ type: 'control', action: 'pause' })}
                    className="flex-1"
                    disabled={sim.phase !== 'simulating'}
                  >
                    Pause stream
                  </Button>
                  <Button
                    variant="outline-sm"
                    onClick={() => send({ type: 'control', action: 'resume' })}
                    className="flex-1"
                    disabled={sim.phase !== 'simulating'}
                  >
                    Resume
                  </Button>
                </div>

                {sim.phase === 'complete' && outcomeSummary && (
                  <div className="border-t border-hairline pt-2 text-body-sm text-body-mid">
                    <Eyebrow className="mb-1 text-accent-breeze">Outcome summary</Eyebrow>
                    <div className="line-clamp-3">{JSON.stringify(outcomeSummary).slice(0, 220)}…</div>
                  </div>
                )}

                <Button
                  variant="outline-sm"
                  onClick={resetToPrompt}
                  className="mt-1 w-full text-hostile border-hostile/30"
                >
                  End session &amp; new scenario
                </Button>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* Error state — LLM / WS fault panel with recovery actions */}
      {(simError || sim.phase === 'error') && (
        <Card padding="md" className="mx-auto mt-12 max-w-xl space-y-3 border-hostile bg-canvas-soft">
          <Eyebrow className="text-hostile">⚠ Simulation engine error</Eyebrow>
          <p className="font-mono text-body-sm text-body">
            {simError || sim.error || 'Unknown error during theater simulation.'}
          </p>
          <div className="flex gap-3">
            <Button variant="outline-sm" onClick={onTryAgain} className="text-accent-breeze">
              Try again
            </Button>
            <Button variant="outline-sm" href="/settings/llm" className="text-accent-sunset">
              Check settings
            </Button>
          </div>
        </Card>
      )}

      {sim.phase === 'complete' && (
        <Card padding="lg" className="mx-auto mt-6 max-w-2xl text-center text-body-sm">
          <Eyebrow className="mb-1 text-accent-breeze">Theater closed</Eyebrow>
          <p className="text-body-mid">
            Simulation run complete. Use top-bar or panel buttons for PDF/HTML export, fork, or start a fresh scenario. Analyst chat remains available on the completed run.
          </p>
        </Card>
      )}
    </div>
  );
}

export default function LiveSimulationWorkspace({ initialPrompt = '' }: LiveSimulationWorkspaceProps) {
  const { isAuthenticated, isGuest, continueAsGuest, devGuestMode, loading: authLoading } = useAuth();
  // Architectural note: LiveSimulationWorkspace remains the single source of truth for the entire prompt-to-live-simulation
  // hero flow (state, WS hooks, handlers, derived phase flags). We decompose at three natural UI seams (AuthGate,
  // PromptHero, LivePhaseRenderer) as small co-located components inside this file. This keeps the flagship view
  // readable and the orchestrator thin while honoring the original "no new files / no over-extraction" constraint.
  const [prompt, setPrompt] = useState(initialPrompt);
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; forkScenarioId?: string | null }>>([]);
  const [runProfile, setRunProfile] = useState<SimulationRunProfile>({ tempo: 'balanced', intensity: 'balanced' });

  // Live run id discovered post-start for chat + map layers/annotations/drawings during active sim
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [outcomeSummary, setOutcomeSummary] = useState<Record<string, unknown> | null>(null);
  const [simError, setSimError] = useState<string | null>(null);

  // Simple HUD toast system (no external deps)
  const [toast, setToast] = useState<{ msg: string; kind: 'success' | 'error' | 'info' } | null>(null);

  const isAuthed = isAuthenticated;
  const authChecked = !authLoading;

  // sdd-3: Simulation Engine readiness (user will add real LLM key later)
  // When false, we show beautiful, helpful "not configured" states instead of hard failures.
  const [isSimulationEngineReady, setIsSimulationEngineReady] = useState(true);

  useEffect(() => {
    getLLMSettings()
      .then((s: { api_key_set: boolean; engine_ready?: boolean }) =>
        setIsSimulationEngineReady(s.engine_ready ?? s.api_key_set)
      )
      .catch(() => setIsSimulationEngineReady(false));
  }, []);

  const { messages, isConnected, reconnecting, send } = useWebSocket(scenarioId);
  const sim = useSimulation(messages);
  const { movementUpdates } = useSimulationStream(messages);

  // Effective run id: prefer early discovery, fall back to terminal complete signal
  const effectiveRunId = activeRunId || sim.runId;

  // Refs for latest volatile values inside stable keyboard listener (prevents stale closures + unnecessary re-subscriptions)
  // Declared early so the keyboard effect can safely reference fresh values.
  const scenarioIdRef = useRef(scenarioId);
  const isAuthedRef = useRef(isAuthed);
  const prevPhaseRef = useRef<string | null>(null);
  const wasConnectedRef = useRef(false);
  const lastErrorIndexRef = useRef(-1);
  useEffect(() => { scenarioIdRef.current = scenarioId; }, [scenarioId]);
  useEffect(() => { isAuthedRef.current = isAuthed; }, [isAuthed]);

  // Log simulation phase transitions
  useEffect(() => {
    if (prevPhaseRef.current !== sim.phase) {
      log.info('war-room', `state → ${sim.phase}`, { scenarioId, runId: effectiveRunId });
      prevPhaseRef.current = sim.phase;
    }
  }, [sim.phase, scenarioId, effectiveRunId]);

  // Log WebSocket connect / disconnect lifecycle
  useEffect(() => {
    if (!scenarioId) return;
    if (isConnected && !wasConnectedRef.current) {
      log.info('war-room', 'ws connected', { scenarioId });
      wasConnectedRef.current = true;
    } else if (!isConnected && wasConnectedRef.current && !reconnecting) {
      log.info('war-room', 'ws disconnected', { scenarioId });
      wasConnectedRef.current = false;
    }
  }, [isConnected, reconnecting, scenarioId]);

  // Handle structured error events from the simulation WebSocket
  useEffect(() => {
    messages.forEach((msg, idx) => {
      if (msg.type === 'error' && idx > lastErrorIndexRef.current) {
        lastErrorIndexRef.current = idx;
        log.error('war-room', 'llm error received', {
          message: msg.message,
          error_kind: msg.error_kind,
          recoverable: msg.recoverable,
        });
        setSimError((msg.message as string) ?? 'Simulation engine error. Check settings.');
      }
    });
  }, [messages]);

  // Toast helper with auto-dismiss (stable for handler deps)
  const showToast = useCallback((msg: string, kind: 'success' | 'error' | 'info' = 'info', ms = 3200) => {
    setToast({ msg, kind });
    window.setTimeout(() => setToast(null), ms);
  }, []);

  // Handle chat during simulation (research agent) - uses runId (early discovery or post-complete)
  const handleChatSend = useCallback(async (text: string) => {
    if (!effectiveRunId) {
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Analyst channel opening. Chat activates once the simulation run registers (moments after EXECUTE).' 
      }]);
      return;
    }

    setChatMessages(prev => [...prev, { role: 'user', content: text }]);

    try {
      const data: ChatReply = await sendChatToRun(effectiveRunId, text);
      const forkId = data.fork_scenario_id ?? data.forked_scenario_id ?? null;
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: data.reply || 'Analysis received.',
        forkScenarioId: forkId
      }]);
      if (data.triggered_fork || forkId) {
        showToast('Branch forked successfully. Open the new scenario from the analyst message.', 'success');
      }
    } catch (e: any) {
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Analyst temporarily unavailable. Try again in a moment.' }]);
      showToast('Chat failed: ' + (e?.message || 'channel error'), 'error');
    }
  }, [effectiveRunId, showToast]);

  // Launch a new live simulation (full backend flow)
  const launchSimulation = useCallback(async () => {
    if (!prompt.trim()) {
      setError('Enter a scenario description (e.g. "India-China border escalation in Ladakh")');
      return;
    }
    if (!isAuthed) {
      setError('Authentication required. Please sign in or continue as guest to launch live simulations.');
      showToast('Sign in or continue as guest to use the War Room.', 'error');
      return;
    }

    if (isGuest) {
      const guestReady = await AuthManager.ensureGuestBackendSession();
      if (!guestReady) {
        setError('Could not start guest session. Retry Continue as guest or sign in.');
        showToast('Guest session failed — try again.', 'error');
        return;
      }
    }

    if (!isSimulationEngineReady) {
      setError('Simulation engine not configured. Add a valid LLM API key in Settings → Simulation Engine.');
      showToast('Configure your LLM key in Settings before launching.', 'error', 5000);
      return;
    }

    setIsCreating(true);
    setError(null);
    setScenarioId(null);
    setActiveRunId(null);
    setOutcomeSummary(null);
    setChatMessages([]);
    setSimError(null);

    try {
      const created = await createScenario({ prompt: prompt.trim() });
      setScenarioId(created.id);
      showToast('Scenario created. Connecting to simulation engine...', 'info', 1800);
    } catch (e: any) {
      setError(e?.message || 'Failed to create scenario. Check auth and backend.');
      showToast('Launch failed — verify credentials and LLM provider.', 'error');
    } finally {
      setIsCreating(false);
    }
  }, [prompt, isAuthed, isGuest, showToast, isSimulationEngineReady]);

  // Send start command when user clicks Begin in MissionBriefing
  // Immediately discover the freshly-created run for chat + live map layers during simulation
  const handleStartSimulation = useCallback(async (profile: SimulationRunProfile) => {
    setRunProfile(profile);
    send({ type: 'control', action: 'start', profile });
    setOutcomeSummary(null);

    // Best-effort early run discovery (run is created server-side before first event)
    if (scenarioId) {
      try {
        const runs = await fetchRuns(scenarioId);
        if (runs && runs.length > 0) {
          const latest = runs[runs.length - 1];
          setActiveRunId(latest.id);
          showToast('Run registered. Analyst chat and map tools now live.', 'success', 1600);
        }
      } catch {
        // Graceful: sim will still work; runId will arrive on complete
      }
    }
  }, [scenarioId, send, showToast]);

  // Capture outcome + clear early runId on terminal complete
  useEffect(() => {
    if (sim.phase === 'complete' && messages.length) {
      const last = messages[messages.length - 1];
      if (last.type === 'simulation_complete') {
        setOutcomeSummary((last as any).outcome_summary || null);
        if ((last as any).run_id) {
          setActiveRunId((last as any).run_id as string); // ensure
        }
        showToast('Simulation complete. Review outcome, export, or fork.', 'success', 4000);
      }
    }
    if (sim.phase === 'error') {
      setSimError((prev) => prev ?? sim.error ?? 'Simulation engine error. Check settings.');
      showToast('Simulation error — see details below.', 'error');
    }
  }, [sim.phase, sim.error, messages, showToast]);

  const resetToPrompt = useCallback(() => {
    setScenarioId(null);
    setActiveRunId(null);
    setOutcomeSummary(null);
    setChatMessages([]);
    setError(null);
    setSimError(null);
    setRunProfile({ tempo: 'balanced', intensity: 'balanced' });
    lastErrorIndexRef.current = -1;
    wasConnectedRef.current = false;
    prevPhaseRef.current = null;
    // keep prompt for quick re-launch UX
    showToast('Session ended. Ready for new scenario.', 'info', 1400);
  }, [showToast]);

  const handleTryAgain = useCallback(() => {
    setSimError(null);
    resetToPrompt();
  }, [resetToPrompt]);

  const handleFork = useCallback(async () => {
    if (!scenarioId) return;
    try {
      const cloned = await cloneScenario(scenarioId);
      showToast(`Fork created: ${cloned.id.slice(0,8)}...`, 'success');
      // Open the fork detail (preserves snapshot for review/replay). User can launch fresh from library or war-room.
      window.open(`/scenario/${cloned.id}`, '_blank');
    } catch (e: any) {
      showToast('Fork failed: ' + (e?.message || 'try again'), 'error');
    }
  }, [scenarioId, showToast]);

  const handleExport = useCallback(async (kind: 'pdf' | 'replay') => {
    const rid = effectiveRunId;
    if (!rid) {
      showToast('Export available after simulation completes (run registered).', 'info');
      return;
    }
    try {
      await downloadReport(rid, kind);
      showToast(`${kind === 'pdf' ? 'PDF report' : 'HTML replay'} downloaded.`, 'success');
    } catch (e: any) {
      showToast('Export failed: ' + (e?.message || 'backend unavailable'), 'error');
    }
  }, [effectiveRunId, showToast]);

  // Keyboard support: Cmd/Ctrl+Enter launch (idle), Esc reset active session, robust auth guard
  // Uses refs for scenarioId/isAuthed to avoid stale closures and re-binding listener on every keystroke.
  // Placed after handler declarations so all useCallback refs are initialized (no TDZ).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'enter' && !scenarioIdRef.current && isAuthedRef.current) {
        e.preventDefault();
        launchSimulation();
      }
      if (e.key === 'Escape' && scenarioIdRef.current) {
        e.preventDefault();
        if (confirm('End current session and return to prompt?')) {
          resetToPrompt();
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'r' && scenarioIdRef.current) {
        e.preventDefault();
        resetToPrompt();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e' && scenarioIdRef.current) {
        e.preventDefault();
        handleExport('pdf');
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f' && scenarioIdRef.current) {
        e.preventDefault();
        handleFork();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [launchSimulation, resetToPrompt, handleExport, handleFork]); // stable due to useCallback; refs handle freshness of conditions

  // Derive current phase UI (production phase orchestration)
  const showEnrichment = scenarioId && (sim.phase === 'connecting' || sim.phase === 'enriching');
  const showBriefing = scenarioId && sim.phase === 'briefing' && sim.briefing;
  const showSimulation = scenarioId && (sim.phase === 'simulating' || sim.phase === 'complete');

  const eventsForMap = sim.events.map((e, idx) => ({
    ...e,
    id: `evt-${idx}`,
  })) as any;

  return (
    <div className="min-h-screen bg-canvas text-body">
      <div
        role="status"
        className="border-b border-accent-sunset/30 bg-accent-sunset/5 px-4 py-3 text-center"
      >
        <p className="font-mono text-[12px] uppercase tracking-caption-mono-sm text-accent-sunset">
          Advanced / Legacy — use <a href="/play" className="underline">/play</a> for wargame
        </p>
      </div>
      <div className="sticky top-0 z-50 border-b border-hairline bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <div className="min-w-0">
                <Eyebrow className="text-accent-sunset">KshetraNetra // War room</Eyebrow>
                <h2 className="font-sans text-display-xs font-normal tracking-display-sm text-ink truncate">
                  Live geopolitical simulation
                </h2>
              </div>
              {scenarioId && (
                <div className="rounded-sm border border-hairline bg-canvas-soft px-3 py-1.5 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm text-body-mid shrink-0">
                  {sim.phase} · {effectiveRunId ? `Run ${effectiveRunId.slice(0, 6)}` : 'Pending run'}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              <Button variant="outline-sm" href="/play" className="shrink-0 text-accent-breeze">
                Play wargame
              </Button>
              <div className="flex items-center gap-3 rounded-sm border border-hairline bg-canvas-soft px-3 py-2 font-mono text-caption-mono-sm uppercase tracking-caption-mono-sm">
                <span className="text-body-mid whitespace-nowrap">
                  {scenarioId ? `Scenario ${scenarioId.slice(0, 8)}` : 'Awaiting input'}
                </span>
                <span className={`whitespace-nowrap ${isConnected ? 'text-accent-breeze' : 'text-hostile'}`}>
                  {isConnected ? 'Secure link' : 'Link pending'}
                </span>
              </div>

              <Button
                variant="outline-sm"
                href="/settings/llm"
                className="shrink-0 normal-case tracking-normal"
                title="Configure LLM API keys in Settings"
              >
                Sim engine: {isSimulationEngineReady ? 'Ready' : 'Not ready'}
              </Button>

              {scenarioId && (
                <div className="flex flex-wrap items-center gap-2 rounded-sm border border-hairline bg-canvas-soft p-1.5">
                  <Button
                    variant="outline-sm"
                    onClick={resetToPrompt}
                    title="End session (Esc / ⌘R)"
                    className="shrink-0"
                  >
                    New scenario
                  </Button>
                  <Button
                    variant="outline-sm"
                    onClick={handleFork}
                    className="text-accent-sunset shrink-0"
                    title="Clone current scenario as fork"
                  >
                    Fork
                  </Button>
                  {effectiveRunId && (
                    <>
                      <Button
                        variant="outline-sm"
                        onClick={() => handleExport('pdf')}
                        title="Download classified PDF report"
                        className="shrink-0"
                      >
                        PDF
                      </Button>
                      <Button
                        variant="outline-sm"
                        onClick={() => handleExport('replay')}
                        title="Download self-contained HTML replay"
                        className="shrink-0"
                      >
                        HTML
                      </Button>
                    </>
                  )}
                  <Button
                    variant="outline-sm"
                    onClick={() => window.location.reload()}
                    className="text-hostile border-hostile/30 shrink-0"
                  >
                    Hard reset
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <Card
          padding="md"
          className={`fixed right-6 top-20 z-[60] font-mono text-body-sm ${
            toast.kind === 'success'
              ? 'border-accent-breeze/30 bg-canvas-soft text-accent-breeze'
              : toast.kind === 'error'
                ? 'border-hostile/30 bg-canvas-soft text-hostile'
                : 'text-accent-sunset'
          }`}
        >
          {toast.msg}
        </Card>
      )}

      {/* AUTH GATE — robust, clear messaging if not logged in (core requirement) */}
      {authChecked && !isAuthed && !scenarioId && (
        <AuthGate
          devGuestMode={devGuestMode}
          onGuest={() => {
            void continueAsGuest();
          }}
        />
      )}

      {/* New Scenario Prompt - Hero when idle (only for authed users) */}
      {!scenarioId && isAuthed && (
        <PromptHero
          prompt={prompt}
          setPrompt={setPrompt}
          isCreating={isCreating}
          error={error}
          showToast={showToast}
          launchSimulation={launchSimulation}
          isSimulationEngineReady={isSimulationEngineReady}
          isGuest={isGuest}
        />
      )}

      {/* Live Experience — full prompt-to-sim flow with beautiful phase handoff */}
      {scenarioId && isAuthed && (
        <LivePhaseRenderer
          prompt={prompt}
          sim={sim}
          effectiveRunId={effectiveRunId}
          isConnected={isConnected}
          reconnecting={reconnecting}
          showEnrichment={showEnrichment}
          showBriefing={showBriefing}
          showSimulation={showSimulation}
          eventsForMap={eventsForMap}
          chatMessages={chatMessages}
          outcomeSummary={outcomeSummary}
          resetToPrompt={resetToPrompt}
          handleFork={handleFork}
          handleExport={handleExport}
          handleChatSend={handleChatSend}
          send={send}
          handleStartSimulation={handleStartSimulation}
          movementUpdates={movementUpdates}
          simError={simError}
          onTryAgain={handleTryAgain}
        />
      )}
    </div>
  );
}
