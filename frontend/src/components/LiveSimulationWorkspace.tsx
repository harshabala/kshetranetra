'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useSimulation } from '@/hooks/useSimulation';
import { useSimulationStream } from '@/hooks/useSimulationStream';
import EnrichmentLoader from '@/components/EnrichmentLoader';
import MissionBriefing from '@/components/MissionBriefing';
import SimulationPhaseProgress from '@/components/SimulationPhaseProgress';
import { DynamicTacticalMap } from '@/lib/dynamic-heavy';
import Link from 'next/link';
import ChatPanel from '@/components/ChatPanel';
import SimulationHistoryPanel from '@/components/SimulationHistoryPanel';
import { 
  createScenario, 
  cloneScenario, 
  fetchRuns, 
  sendChatToRun, 
  downloadReport,
  getLLMSettings,
} from '@/lib/api';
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
        <button
          key={i}
          onClick={() => onSelect(p)}
          className="text-left text-[11px] px-3 py-1.5 rounded-full border border-white/10 bg-white/5 hover:border-[#c9983a]/40 hover:text-[#c9983a] transition font-mono tracking-tight"
          disabled={disabled}
        >
          {p.length > 72 ? p.slice(0, 69) + '…' : p}
        </button>
      ))}
    </div>
  );
}

/**
 * AuthGate — small presentational component for the unauthenticated state.
 * Extracted to keep the main orchestrator focused on flow coordination.
 */
function AuthGate() {
  return (
    <div className="max-w-3xl mx-auto px-6 pt-20 pb-16 text-center">
      <div className="hud-panel rounded-3xl p-10 border-l-4 border-l-[#ff0040]">
        <p className="hud-kicker text-[#ff0040]">ACCESS DENIED</p>
        <h1 className="mt-3 text-5xl font-semibold tracking-tighter text-white">War Room requires authentication</h1>
        <p className="mt-4 text-lg text-white/70 max-w-md mx-auto">
          Live simulation launches the full LLM pipeline (parser → world state → runner). All operations are scoped to your secure session.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/login?next=/war-room" className="inline-block px-10 py-3 rounded-full bg-white text-black font-semibold tracking-widest text-sm hover:bg-[#c9983a] hover:text-black transition">
            SIGN IN TO LAUNCH
          </Link>
          <Link href="/register?next=/war-room" className="inline-block px-10 py-3 rounded-full border border-white/30 text-white font-semibold tracking-widest text-sm hover:bg-white/5 transition">
            CREATE SECURE ACCOUNT
          </Link>
        </div>
        <p className="mt-6 text-[10px] text-white/40 font-mono">JWT-protected. Tokens stored locally (XSS tradeoff noted in project docs).</p>
      </div>
      <div className="mt-6 text-xs text-white/30">The backend rejects unauthenticated WebSocket and chat/run creation.</div>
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
}: {
  prompt: string;
  setPrompt: (p: string) => void;
  isCreating: boolean;
  error: string | null;
  showToast: (msg: string, kind?: 'success' | 'error' | 'info', ms?: number) => void;
  launchSimulation: () => void;
  isSimulationEngineReady: boolean;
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
        <p className="hud-kicker text-[#c9983a]">CLASSIFIED // SIMULATION THEATER</p>
        <h1 className="mt-3 text-6xl font-semibold tracking-tighter text-white">Describe the conflict.</h1>
        <p className="mt-4 text-xl text-white/60 max-w-xl mx-auto">
          The engine will parse intent, build the world state from live intelligence, and run a step-by-step simulation on the tactical map with analyst chat.
        </p>
      </div>

      <div className="hud-panel rounded-3xl p-8">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. China initiates a naval blockade of Taiwan. The US Pacific Fleet moves to intervene, while Japan declares a state of emergency."
          className="w-full h-32 bg-black/40 border border-white/10 rounded-2xl p-6 text-lg placeholder:text-white/30 focus:outline-none focus:border-[#c9983a]/50 font-light resize-y"
          disabled={isCreating}
        />

        <QuickPromptChips
          prompts={QUICK_PROMPTS}
          onSelect={(p) => { setPrompt(p); showToast('Prompt loaded. Press Launch or ⌘⏎', 'info', 1200); }}
          disabled={isCreating}
        />

        <div className="mt-4 flex items-center justify-between">
          <div className="text-[10px] text-white/40 font-mono">⌘ + ENTER TO LAUNCH • ESC / ⌘R TO RESET</div>
          <button
            onClick={launchSimulation}
            disabled={isCreating || !prompt.trim()}
            className="px-10 py-3 rounded-full bg-white text-black font-semibold tracking-widest text-sm disabled:opacity-40 hover:bg-[#c9983a] hover:text-black transition"
          >
            {isCreating ? 'INITIALIZING THEATER...' : 'LAUNCH LIVE SIMULATION'}
          </button>
        </div>

        {/* sdd-3: Prominent, beautiful, non-blocking status when LLM key is not yet configured */}
        {!isSimulationEngineReady && (
          <div className="mt-4 p-4 rounded-2xl border border-[#c9983a]/30 bg-[#c9983a]/5 text-sm">
            <div className="flex items-start gap-3">
              <div className="text-[#c9983a] font-bold mt-0.5">⚡</div>
              <div className="flex-1">
                <div className="font-semibold text-[#c9983a]">Simulation Engine not configured yet</div>
                <div className="text-white/70 mt-1 text-[13px]">
                  The full live experience (enrichment → tactical map → AI analyst + forking) requires a Claude or OpenAI key. 
                  Everything else is fully built and ready.
                </div>
                <Link href="/settings/llm" className="inline-block mt-2 text-xs text-[#c9983a] underline hover:no-underline">
                  Configure simulation engine in-app →
                </Link>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 text-[#ff0040] text-sm font-mono border border-[#ff0040]/30 bg-[#ff0040]/5 p-3 rounded">
            {error}
          </div>
        )}
      </div>

      <div className="mt-8 text-center text-[10px] text-white/30 font-mono tracking-widest">
        REAL-TIME • FORKABLE FROM CHAT • PDF / HTML REPLAY EXPORT • TACTICAL MAP + ANALYST CHANNEL<br />
        <span className="text-[#c9983a]/70">Requires valid LLM key (Claude/OpenAI recommended) in backend .env</span>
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
      {/* Slim persistent session status strip (excellent UX) */}
      <div className="flex items-center justify-between py-3 px-2 text-xs font-mono border-b border-white/10 mb-4">
        <div className="flex items-center gap-3 text-white/60">
          <span className="text-[#c9983a] tracking-[2px]">OPERATIONAL THEATER</span>
          <span className="text-white/80">{prompt.slice(0, 92)}{prompt.length > 92 ? '…' : ''}</span>
        </div>
        <div className="flex items-center gap-4 text-white/50">
          <span>STEP {sim.events.length}</span>
          <span className={sim.phase === 'complete' ? 'text-[#00ff41]' : ''}>{sim.phase.toUpperCase()}</span>
          {!isConnected && reconnecting && <span className="text-[#ffbf00]">WS RECONNECTING…</span>}
          {!isConnected && !reconnecting && <span className="text-[#ff0040]">WS DISCONNECTED</span>}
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
            {/* Tactical Map — now receives effectiveRunId for live layers/annotations/drawings */}
            <div className="hud-panel rounded-3xl overflow-hidden border border-white/10 bg-black flex flex-col">
              <div className="px-4 py-2 border-b border-white/10 text-[10px] font-mono flex items-center justify-between text-white/50">
                <span>TACTICAL MAP • BACKEND LAYERS + DRAWINGS + HEATMAP</span>
                <span>{effectiveRunId ? `RUN:${effectiveRunId.slice(0,8)}` : 'AWAITING RUN ID'}</span>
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
            </div>

            {/* Right Panel: Chat / History tabs + Session */}
            <div className="flex flex-col gap-4">
              <div className="flex-1 min-h-0 flex flex-col">
                <div className="flex border border-white/10 rounded-t-2xl overflow-hidden bg-black/40">
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('chat')}
                    className={`flex-1 py-2 text-[10px] font-mono tracking-[0.22em] uppercase transition ${
                      rightPanelTab === 'chat'
                        ? 'bg-white/10 text-[#c9983a] border-b-2 border-[#c9983a]'
                        : 'text-white/50 hover:text-white/80'
                    }`}
                  >
                    CHAT
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightPanelTab('history')}
                    className={`flex-1 py-2 text-[10px] font-mono tracking-[0.22em] uppercase transition ${
                      rightPanelTab === 'history'
                        ? 'bg-white/10 text-[#c9983a] border-b-2 border-[#c9983a]'
                        : 'text-white/50 hover:text-white/80'
                    }`}
                  >
                    HISTORY
                  </button>
                </div>
                <div className="flex-1 min-h-0">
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

              {/* Compact Session Controls — production polish */}
              <div className="hud-panel rounded-3xl p-4 text-sm space-y-2.5 border border-white/10">
                <div className="text-[10px] font-mono tracking-[1.5px] text-white/50 pb-1">SESSION CONTROLS</div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => send({ type: 'control', action: 'pause' })}
                    className="flex-1 py-2 border border-white/20 rounded-xl hover:bg-white/5 text-xs"
                    disabled={sim.phase !== 'simulating'}
                  >
                    PAUSE STREAM
                  </button>
                  <button 
                    onClick={() => send({ type: 'control', action: 'resume' })}
                    className="flex-1 py-2 border border-white/20 rounded-xl hover:bg-white/5 text-xs"
                    disabled={sim.phase !== 'simulating'}
                  >
                    RESUME
                  </button>
                </div>

                {sim.phase === 'complete' && outcomeSummary && (
                  <div className="pt-2 border-t border-white/10 text-[11px] text-white/70">
                    <div className="font-mono text-[9px] tracking-widest text-[#00ff41] mb-1">OUTCOME SUMMARY</div>
                    <div className="line-clamp-3">{JSON.stringify(outcomeSummary).slice(0, 220)}…</div>
                  </div>
                )}

                <button 
                  onClick={resetToPrompt}
                  className="w-full py-2 text-[#ff0040] border border-[#ff0040]/30 rounded-xl text-xs tracking-widest hover:bg-[#ff0040]/10 mt-1"
                >
                  END SESSION &amp; NEW SCENARIO
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error state — LLM / WS fault panel with recovery actions */}
      {(simError || sim.phase === 'error') && (
        <div className="max-w-xl mx-auto mt-12 border border-[#ff0040] bg-[#1a0008] rounded p-4 space-y-3">
          <p className="text-[#ff0040] font-mono text-sm font-bold">
            ⚠ SIMULATION ENGINE ERROR
          </p>
          <p className="text-gray-300 font-mono text-xs">
            {simError || sim.error || 'Unknown error during theater simulation.'}
          </p>
          <div className="flex gap-3">
            <button
              onClick={onTryAgain}
              className="px-3 py-1 border border-[#00ff41] text-[#00ff41] font-mono text-xs hover:bg-[#00ff41] hover:text-black transition-colors"
            >
              TRY AGAIN
            </button>
            <Link
              href="/settings/llm"
              className="px-3 py-1 border border-[#ffbf00] text-[#ffbf00] font-mono text-xs hover:bg-[#ffbf00] hover:text-black transition-colors"
            >
              CHECK SETTINGS
            </Link>
          </div>
        </div>
      )}

      {/* Complete success state reinforcement */}
      {sim.phase === 'complete' && (
        <div className="max-w-2xl mx-auto mt-6 p-5 hud-panel text-center text-sm border border-[#00ff41]/20">
          <div className="text-[#00ff41] font-mono tracking-widest text-xs mb-1">THEATER CLOSED</div>
          <div>Simulation run complete. Use top-bar or panel buttons for PDF/HTML export, fork, or start a fresh scenario. Analyst chat remains available on the completed run.</div>
        </div>
      )}
    </div>
  );
}

export default function LiveSimulationWorkspace({ initialPrompt = '' }: LiveSimulationWorkspaceProps) {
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

  // Auth state for robust gate
  const [isAuthed, setIsAuthed] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState(false);

  // sdd-3: Simulation Engine readiness (user will add real LLM key later)
  // When false, we show beautiful, helpful "not configured" states instead of hard failures.
  const [isSimulationEngineReady, setIsSimulationEngineReady] = useState(true);

  useEffect(() => {
    if (!isAuthed) return;
    getLLMSettings()
      .then((s: { api_key_set: boolean; engine_ready?: boolean }) =>
        setIsSimulationEngineReady(s.engine_ready ?? s.api_key_set)
      )
      .catch(() => setIsSimulationEngineReady(false));
  }, [isAuthed]);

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
      setError('Authentication required. Please sign in to launch live simulations.');
      showToast('Login required for War Room operations.', 'error');
      return;
    }

    if (!isSimulationEngineReady) {
      showToast(
        'LLM key not configured — launch may fail at enrichment. Open Settings → LLM.',
        'info',
        5000,
      );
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
  }, [prompt, isAuthed, showToast, isSimulationEngineReady]);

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

  // Auth check on mount + when token changes (robust gate)
  useEffect(() => {
    const check = () => {
      const authed = AuthManager.isAuthenticated();
      setIsAuthed(authed);
      setAuthChecked(true);
    };
    check();
    // Listen for storage changes (login in other tab)
    const onStorage = (ev: StorageEvent) => { if (ev.key?.includes('token')) check(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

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

  // Quick-start examples (makes War Room the obvious launch point)
  const QUICK_PROMPTS = [
    "China initiates a naval blockade of Taiwan. US Pacific Fleet intervenes; Japan declares emergency.",
    "India-Pakistan escalation over Kashmir — limited strikes, international mediation attempt.",
    "Arctic resource conflict: Russia, China, and NATO members contest new shipping lanes.",
    "Iran closes Strait of Hormuz after proxy clash; global energy markets spike.",
  ];

  return (
    <div className="min-h-screen bg-[#0d0f15] text-[#ddd5c0]">
      {/* Top Command Bar — HUD centerpiece */}
      <div className="border-b border-white/10 bg-black/70 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.3em] text-[#c9983a] uppercase">KSHETRANETRA // WAR ROOM</div>
              <div className="text-2xl font-semibold tracking-tight text-white">Live Geopolitical Simulation</div>
            </div>
            {scenarioId && (
              <div className="ml-4 px-3 py-1 rounded-full border border-white/10 bg-white/5 text-[10px] font-mono tracking-widest text-white/70">
                {sim.phase.toUpperCase()} • {effectiveRunId ? `RUN ${effectiveRunId.slice(0,6)}` : 'PENDING RUN'}
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 text-right text-[10px] font-mono">
            <div className="text-white/40">
              {scenarioId ? `SCENARIO ${scenarioId.slice(0, 8).toUpperCase()}` : 'AWAITING INPUT'}
            </div>
            <div className={isConnected ? 'text-[#00ff41]' : 'text-[#ff0040]'}>
              {isConnected ? 'SECURE LINK' : 'LINK PENDING'}
            </div>

            {/* sdd-3: LLM / Simulation Engine status (visible at all times) */}
            <Link
              href="/settings/llm"
              className="pl-3 border-l border-white/10 text-[9px] tracking-widest text-[#c9983a]/70 hover:text-[#c9983a]"
              title="Configure LLM_PROVIDER + LLM_API_KEY in backend .env"
            >
              SIM ENGINE: {isSimulationEngineReady ? 'READY' : 'KEY REQUIRED'}
            </Link>

            {/* Session Controls in top bar (always visible when active) */}
            {scenarioId && (
              <div className="flex items-center gap-2 pl-4 border-l border-white/10">
                <button
                  onClick={resetToPrompt}
                  className="px-3 py-1 text-xs border border-white/20 rounded hover:bg-white/5 transition"
                  title="End session (Esc / ⌘R)"
                >
                  NEW SCENARIO
                </button>
                <button
                  onClick={handleFork}
                  className="px-3 py-1 text-xs border border-[#c9983a]/40 text-[#c9983a] rounded hover:bg-[#c9983a]/10 transition"
                  title="Clone current scenario as fork"
                >
                  FORK
                </button>
                {effectiveRunId && (
                  <>
                    <button
                      onClick={() => handleExport('pdf')}
                      className="px-3 py-1 text-xs border border-white/20 rounded hover:bg-white/5 transition"
                      title="Download classified PDF report"
                    >
                      PDF
                    </button>
                    <button
                      onClick={() => handleExport('replay')}
                      className="px-3 py-1 text-xs border border-white/20 rounded hover:bg-white/5 transition"
                      title="Download self-contained HTML replay"
                    >
                      HTML
                    </button>
                  </>
                )}
                <button
                  onClick={() => window.location.reload()}
                  className="px-3 py-1 text-xs text-[#ff0040] border border-[#ff0040]/30 rounded hover:bg-[#ff0040]/10"
                >
                  HARD RESET
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Global Toast (HUD style) */}
      {toast && (
        <div className={`fixed top-20 right-6 z-[60] px-5 py-2 rounded-xl font-mono text-xs tracking-widest border shadow-xl
          ${toast.kind === 'success' ? 'bg-[#00ff41]/10 text-[#00ff41] border-[#00ff41]/30' : ''}
          ${toast.kind === 'error' ? 'bg-[#ff0040]/10 text-[#ff0040] border-[#ff0040]/30' : ''}
          ${toast.kind === 'info' ? 'bg-[#c9983a]/10 text-[#c9983a] border-[#c9983a]/30' : ''}`}>
          {toast.msg}
        </div>
      )}

      {/* AUTH GATE — robust, clear messaging if not logged in (core requirement) */}
      {authChecked && !isAuthed && !scenarioId && <AuthGate />}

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
