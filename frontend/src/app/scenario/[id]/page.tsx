"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import BranchComparison from "@/components/BranchComparison";
import ChatPanel from "@/components/ChatPanel";
import EnrichmentLoader from "@/components/EnrichmentLoader";
import ErrorBoundary from "@/components/ErrorBoundary";
import EventFeed from "@/components/EventFeed";
import HistoryPanel from "@/components/HistoryPanel";
import LoadingFallback from "@/components/LoadingFallback";
import MissionBriefing from "@/components/MissionBriefing";
import OutcomeSummary from "@/components/OutcomeSummary";
import ScenarioDeleteDialog from "@/components/ScenarioDeleteDialog";
import DifficultyBadge from "@/components/DifficultyBadge";
import StatusBadge from "@/components/StatusBadge";
import ThemeToggle from "@/components/ThemeToggle";
import TheaterTransition from "@/components/TheaterTransition";
import TimelineScrubber from "@/components/TimelineScrubber";
import { useNotifications } from "@/components/NotificationProvider";
import { useSimulation } from "@/hooks/useSimulation";
import { useToasts } from "@/hooks/useToasts";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useSoundEffects } from "@/hooks/useSoundEffects";
import CausalityGraph from "@/components/CausalityGraph";

const TacticalMap = dynamic(() => import("@/components/TacticalMap"), {
  ssr: false,
  loading: () => <LoadingFallback label="TACTICAL MAP" />,
});

const EventTimeline = dynamic(() => import("@/components/EventTimeline"), {
  ssr: false,
  loading: () => <LoadingFallback label="TIMELINE" />,
});
import {
  cloneScenario,
  deleteScenario,
  downloadPdfReport,
  downloadReplay,
  getChatHistory,
  getRunReport,
  getScenario,
  getScenarioPlayback,
  sendChatMessage,
  shareRun,
} from "@/lib/api";
import type { Scenario, ScenarioPlayback, SimulationEvent, SimulationRunProfile } from "@/lib/types";

type PageMode = "loading" | "live" | "playback" | "error";
type MobileTab = "events" | "chat" | "timeline";
type ChatPanelMessage = {
  role: "user" | "assistant";
  content: string;
  forkScenarioId?: string | null;
};

const playbackSpeeds = [
  { label: "1X", delay: 1400 },
  { label: "2X", delay: 800 },
  { label: "4X", delay: 420 },
];

export default function ScenarioPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCenter = useMemo<[number, number]>(() => {
    const lat = parseFloat(searchParams.get("lat") || "");
    const lng = parseFloat(searchParams.get("lng") || "");
    if (!isNaN(lat) && !isNaN(lng)) return [lat, lng];
    return [28.6, 77.2]; // default
  }, [searchParams]);
  const [mode, setMode] = useState<PageMode>("loading");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [playback, setPlayback] = useState<ScenarioPlayback | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatPanelMessage[]>([]);
  const [playbackStep, setPlaybackStep] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingReplay, setIsExportingReplay] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [showTransition, setShowTransition] = useState(false);
  const [transitionLabel, setTransitionLabel] = useState("ACQUIRING THEATER");
  const [forkRunIds, setForkRunIds] = useState<string[]>([]);
  const [showRunSelector, setShowRunSelector] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [compareSelection, setCompareSelection] = useState<{ a: string; b: string }>({ a: "", b: "" });
  const [showOutcome, setShowOutcome] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [eventView, setEventView] = useState<"feed" | "timeline" | "causality">("feed");
  const [mobileTab, setMobileTab] = useState<MobileTab>("events");
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const { success, error: pushError, info, warning } = useToasts();
  const { addNotification } = useNotifications();
  const connectionStateRef = useRef(false);
  const lastStreamErrorRef = useRef<string | null>(null);
  const lastPageErrorRef = useRef<string | null>(null);
  const simStartNotifiedRef = useRef(false);
  const simCompleteNotifiedRef = useRef(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("kn-transition");
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as { createdAt?: number; label?: string };
      if (parsed.createdAt && Date.now() - parsed.createdAt < 7000) {
        setTransitionLabel(parsed.label || "ACQUIRING THEATER");
        setShowTransition(true);
        window.setTimeout(() => setShowTransition(false), 1500);
      }
    } catch {
      // Ignore malformed transition state.
    } finally {
      sessionStorage.removeItem("kn-transition");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadScenarioState() {
      try {
        setMode("loading");
        setPageError(null);
        const scenarioData = await getScenario(id);
        if (cancelled) {
          return;
        }

        setScenario(scenarioData);

        if (scenarioData.status === "complete") {
          const playbackData = await getScenarioPlayback(id);
          if (cancelled) {
            return;
          }

          setPlayback(playbackData);
          setMode("playback");
          return;
        }

        setPlayback(null);
        setMode("live");
      } catch (error) {
        if (cancelled) {
          return;
        }

        setPageError(error instanceof Error ? error.message : "Failed to load scenario");
        setMode("error");
      }
    }

    loadScenarioState();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const { messages: wsMessages, isConnected, send } = useWebSocket(mode === "live" ? id : null);
  const sim = useSimulation(wsMessages);
  const activeSteps: SimulationEvent[] = mode === "playback" ? playback?.steps || [] : sim.events;
  const activeRunId = mode === "playback" ? playback?.run.id || null : sim.runId;
  const activePhase = mode === "playback" ? "complete" : sim.phase;
  const currentStep = mode === "playback" ? playbackStep : sim.currentStep;
  const setCurrentStep = mode === "playback" ? setPlaybackStep : sim.setCurrentStep;

  // Task A2: Sound System Hook
  const { muted, toggleMute } = useSoundEffects(activeSteps);

  useEffect(() => {
    if (mode === "playback") {
      setPlaybackStep(0);
    }
  }, [mode, playback?.run.id]);

  useEffect(() => {
    setIsPlaying(true);
  }, [mode, id]);

  useEffect(() => {
    if (activePhase !== "complete") {
      return;
    }
    const timer = setTimeout(() => setShowOutcome(true), 1000);
    return () => clearTimeout(timer);
  }, [activePhase]);

  useEffect(() => {
    if (mode !== "live") {
      connectionStateRef.current = false;
      return;
    }

    if (!connectionStateRef.current && isConnected) {
      info({
        title: "Live stream connected",
        message: "The simulation socket is online and ready to stream events.",
      });
    } else if (connectionStateRef.current && !isConnected && activePhase !== "complete" && activePhase !== "error") {
      warning({
        title: "Live stream disconnected",
        message: "The simulation socket dropped. Refresh if the run stalls.",
        duration: 5200,
      });
    }

    connectionStateRef.current = isConnected;
  }, [activePhase, info, isConnected, mode, warning]);

  useEffect(() => {
    if (pageError && pageError !== lastPageErrorRef.current) {
      pushError({
        title: "Scenario load failed",
        message: pageError,
        persistent: true,
      });
      lastPageErrorRef.current = pageError;
    }
  }, [pageError, pushError]);

  useEffect(() => {
    if (sim.error && sim.error !== lastStreamErrorRef.current) {
      pushError({
        title: "Simulation error",
        message: sim.error,
        persistent: true,
      });
      lastStreamErrorRef.current = sim.error;
    }
  }, [pushError, sim.error]);

  // Notification: simulation started
  useEffect(() => {
    if (sim.phase === "simulating" && !simStartNotifiedRef.current) {
      simStartNotifiedRef.current = true;
      addNotification({
        type: "info",
        title: "Simulation started",
        message: scenario?.prompt_text
          ? `Running scenario: ${scenario.prompt_text.slice(0, 80)}${scenario.prompt_text.length > 80 ? "..." : ""}`
          : "A new simulation run has begun.",
      });
    }
  }, [sim.phase, scenario?.prompt_text, addNotification]);

  // Notification: simulation complete
  useEffect(() => {
    if (activePhase === "complete" && !simCompleteNotifiedRef.current && mode === "live") {
      simCompleteNotifiedRef.current = true;
      const eventCount = activeSteps.reduce((sum, s) => sum + s.events.length, 0);
      addNotification({
        type: "success",
        title: "Simulation complete",
        message: `${eventCount} event${eventCount !== 1 ? "s" : ""} generated across ${activeSteps.length} step${activeSteps.length !== 1 ? "s" : ""}.`,
      });
    }
  }, [activePhase, activeSteps, mode, addNotification]);

  useEffect(() => {
    if (!activeRunId) {
      return;
    }

    getChatHistory(activeRunId)
      .then((history) => {
        setChatMessages(
          history.map((message) => ({
            role: message.role,
            content: message.content,
          })),
        );
        const forks = history
          .filter((m) => m.fork_run_id)
          .map((m) => m.fork_run_id!);
        if (forks.length > 0) {
          setForkRunIds((prev) => {
            const combined = new Set([...prev, ...forks]);
            return Array.from(combined);
          });
        }
      })
      .catch(() => {
        setChatMessages([]);
      });
  }, [activeRunId]);

  useEffect(() => {
    if (!isPlaying || activeSteps.length === 0) {
      return;
    }

    const maxIndex = Math.max(activeSteps.length - 1, 0);
    if (currentStep >= maxIndex) {
      if (activePhase === "complete") {
        setIsPlaying(false);
      }
      return;
    }

    const timer = window.setTimeout(() => {
      setCurrentStep(Math.min(maxIndex, currentStep + 1));
    }, playbackSpeeds[speedIndex].delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeSteps.length, activePhase, currentStep, isPlaying, setCurrentStep, speedIndex]);

  const visibleEvents = useMemo(() => {
    return activeSteps.slice(0, currentStep + 1).flatMap((step) => step.events);
  }, [activeSteps, currentStep]);

  const currentSimTime = activeSteps[currentStep]?.sim_time || "\u2014";

  const handleChatSend = async (message: string) => {
    if (!activeRunId) {
      return;
    }

    setChatMessages((prev) => [...prev, { role: "user", content: message }]);
    const reply = await sendChatMessage(activeRunId, message);
    setChatMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: reply.reply,
        forkScenarioId: reply.fork_scenario_id,
      },
    ]);
    if (reply.fork_run_id) {
      setForkRunIds((prev) =>
        prev.includes(reply.fork_run_id!) ? prev : [...prev, reply.fork_run_id!],
      );
    }
  };

  const handleExport = async () => {
    if (!activeRunId || isExporting) {
      return;
    }

    setIsExporting(true);
    try {
      const report = await getRunReport(activeRunId);
      const blob = new Blob([report.content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = report.filename;
      anchor.click();
      URL.revokeObjectURL(url);
      success({
        title: "Markdown export ready",
        message: report.filename,
      });
    } catch (error) {
      pushError({
        title: "Markdown export failed",
        message: error instanceof Error ? error.message : "Unable to export the Markdown report.",
        persistent: true,
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    if (!activeRunId || isExportingPdf) {
      return;
    }

    setIsExportingPdf(true);
    try {
      await downloadPdfReport(activeRunId);
      success({
        title: "PDF export ready",
        message: "The PDF report was generated and downloaded.",
      });
    } catch (error) {
      pushError({
        title: "PDF export failed",
        message: error instanceof Error ? error.message : "Unable to export the PDF report.",
        persistent: true,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportReplay = async () => {
    if (!activeRunId || isExportingReplay) {
      return;
    }

    setIsExportingReplay(true);
    try {
      await downloadReplay(activeRunId);
      success({
        title: "Replay file downloaded",
        message: "Self-contained HTML replay exported successfully.",
      });
    } catch (error) {
      pushError({
        title: "Replay export failed",
        message: error instanceof Error ? error.message : "Unable to export the replay file.",
        persistent: true,
      });
    } finally {
      setIsExportingReplay(false);
    }
  };

  const handleShare = async () => {
    if (!activeRunId || isSharing) {
      return;
    }

    setIsSharing(true);
    try {
      const result = await shareRun(activeRunId);
      const fullUrl = `${window.location.origin}${result.share_url}`;
      await navigator.clipboard.writeText(fullUrl);
      success({
        title: "Share link copied",
        message: fullUrl,
        action: {
          label: "OPEN LINK",
          onClick: () => window.open(fullUrl, "_blank", "noopener,noreferrer"),
        },
      });
    } catch (error) {
      pushError({
        title: "Share failed",
        message: error instanceof Error ? error.message : "Unable to create a share link.",
        persistent: true,
      });
    } finally {
      setIsSharing(false);
    }
  };

  const handleDelete = async () => {
    if (!scenario || isDeleting) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteScenario(scenario.id);
      success({
        title: "Scenario deleted",
        message: "The scenario and associated run data were removed.",
      });
      router.push("/scenarios");
    } catch (error) {
      pushError({
        title: "Deletion failed",
        message: error instanceof Error ? error.message : "Failed to delete scenario",
        persistent: true,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClone = async () => {
    if (!scenario || isCloning) return;
    setIsCloning(true);
    try {
      const cloned = await cloneScenario(scenario.id);
      success({
        title: "Scenario cloned",
        message: "A draft copy has been created. Redirecting...",
      });
      router.push(`/scenario/${cloned.id}`);
    } catch (error) {
      pushError({
        title: "Clone failed",
        message: error instanceof Error ? error.message : "Failed to clone scenario",
        persistent: true,
      });
    } finally {
      setIsCloning(false);
    }
  };

  const availableRunIds = useMemo(() => {
    const ids: string[] = [];
    if (activeRunId) ids.push(activeRunId);
    for (const fid of forkRunIds) {
      if (!ids.includes(fid)) ids.push(fid);
    }
    return ids;
  }, [activeRunId, forkRunIds]);

  const handleOpenCompare = () => {
    if (availableRunIds.length < 2) return;
    const sel = { a: availableRunIds[0], b: availableRunIds[1] };
    setCompareSelection(sel);
    if (availableRunIds.length === 2) {
      setShowComparison(true);
    } else {
      setShowRunSelector(true);
    }
  };

  if (mode === "loading") {
    return (
      <div className="relative min-h-screen bg-[var(--kn-bg)] flex items-center justify-center">
        {showTransition ? <TheaterTransition label={transitionLabel} /> : null}
        <p className="text-kn-highlight font-mono text-xs tracking-[3px] animate-pulse">
          LOADING SCENARIO STATE...
        </p>
      </div>
    );
  }

  if (mode === "error" || activePhase === "error") {
    return (
      <div className="relative min-h-screen bg-[var(--kn-bg)] flex items-center justify-center">
        {showTransition ? <TheaterTransition label={transitionLabel} /> : null}
        <div className="text-center">
          <p className="text-kn-hostile font-mono text-sm mb-2">SIMULATION ERROR</p>
          <p className="text-gray-400 text-sm">{pageError || sim.error}</p>
          <div className="mt-4 flex justify-center gap-4 text-xs font-mono">
            <Link href="/" className="text-kn-info hover:underline">
              RETURN HOME
            </Link>
            <Link href="/scenarios" className="text-kn-warning hover:underline">
              OPEN LIBRARY
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "live" && (sim.phase === "connecting" || sim.phase === "enriching")) {
    return (
      <div className="relative">
        {showTransition ? <TheaterTransition label={transitionLabel} /> : null}
        <EnrichmentLoader steps={sim.enrichmentSteps} />
      </div>
    );
  }

  if (mode === "live" && sim.phase === "briefing" && sim.briefing) {
    return (
      <div className="relative">
        {showTransition ? <TheaterTransition label={transitionLabel} /> : null}
        <MissionBriefing
          config={sim.briefing.config}
          worldState={sim.briefing.world_state}
          onStart={(profile: SimulationRunProfile) => send({ type: "control", action: "start", profile })}
        />
      </div>
    );
  }

  return (
    <div className="hud-shell scanlines h-[100dvh] overflow-hidden bg-[var(--kn-bg)] flex flex-col lg:grid lg:grid-cols-[1fr_360px] lg:grid-rows-[1fr_auto]">
      {showTransition ? <TheaterTransition label={transitionLabel} /> : null}
      
      {/* Main Left Column (Map + Events on Desktop / Map + Dynamic Tab on Mobile) */}
      <div className="flex flex-col flex-1 min-h-0 lg:border-r border-white/10 relative">
        <div className="hud-panel rounded-none border-x-0 border-t-0 border-b border-white/10 px-4 py-3 shrink-0 scrollbar-hide overflow-x-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="rounded-full border border-kn-info/30 bg-kn-info/10 px-2 py-1 text-kn-info font-mono text-[9px] tracking-[0.26em]">
                WORKSPACE
              </span>
              <Link href="/" className="text-gray-500 font-mono text-[10px] tracking-[0.18em] hover:text-kn-info transition-colors">
                HOME
              </Link>
              <Link href="/scenarios" className="text-gray-500 font-mono text-[10px] tracking-[0.18em] hover:text-kn-warning transition-colors">
                LIBRARY
              </Link>
            </div>

            <div className="flex items-center gap-3">
              {scenario ? (
                <>
                  <DifficultyBadge scenarioId={scenario.id} />
                  <span className="hidden max-w-sm truncate font-mono text-[10px] tracking-[0.16em] text-gray-500 md:block">
                    {scenario.prompt_text}
                  </span>
                </>
              ) : null}
              <button
                type="button"
                onClick={handleExport}
                disabled={!activeRunId || isExporting}
                className="rounded-full border border-kn-warning/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-warning disabled:border-gray-800 disabled:text-gray-600"
              >
                {isExporting ? "EXPORTING" : "EXPORT"}
              </button>
              {activePhase === "complete" ? (
                <>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    disabled={!activeRunId || isExportingPdf}
                    className="rounded-full border border-kn-highlight/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-highlight disabled:border-gray-800 disabled:text-gray-600"
                  >
                    {isExportingPdf ? "GENERATING" : "PDF"}
                  </button>
                  <button
                    type="button"
                    onClick={handleExportReplay}
                    disabled={!activeRunId || isExportingReplay}
                    className="rounded-full border border-kn-warning/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-warning disabled:border-gray-800 disabled:text-gray-600"
                  >
                    {isExportingReplay ? "EXPORTING" : "REPLAY"}
                  </button>
                  <div className="relative">
                  <button
                    type="button"
                    onClick={handleShare}
                      disabled={!activeRunId || isSharing}
                      className="rounded-full border border-kn-info/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-info disabled:border-gray-800 disabled:text-gray-600"
                    >
                      {isSharing ? "SHARING" : "SHARE"}
                    </button>
                  </div>
                </>
              ) : null}
              {scenario ? (
                <button
                  type="button"
                  onClick={handleClone}
                  disabled={isCloning}
                  className="rounded-full border border-kn-info/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-info hover:border-kn-info/60 transition disabled:border-gray-800 disabled:text-gray-600"
                >
                  {isCloning ? "CLONING" : "CLONE"}
                </button>
              ) : null}
              {scenario ? (
                <button
                  type="button"
                  onClick={() => setShowDeleteDialog(true)}
                  className="rounded-full border border-kn-hostile/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-hostile hover:border-kn-hostile/60 transition"
                >
                  DELETE
                </button>
              ) : null}
              <button
                type="button"
                onClick={toggleMute}
                className={`rounded-full border px-3 py-1 text-[10px] font-mono tracking-[0.22em] transition ${
                  muted 
                    ? "border-gray-600 text-gray-500 hover:border-gray-400" 
                    : "border-kn-friendly/40 text-kn-friendly hover:border-kn-friendly/60"
                }`}
              >
                {muted ? "MUTED" : "SOUND: ON"}
              </button>
              {availableRunIds.length >= 2 ? (
                <button
                  type="button"
                  onClick={handleOpenCompare}
                  className="rounded-full border border-kn-info/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-info hover:border-kn-info/60 transition"
                >
                  COMPARE
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className="rounded-full border border-kn-warning/30 px-3 py-1 text-[10px] font-mono tracking-[0.22em] text-kn-warning hover:border-kn-warning/60 transition"
              >
                HISTORY
              </button>
              <StatusBadge status={activePhase} />
              <span className="font-mono text-xs tracking-[0.22em] text-kn-highlight">{currentSimTime}</span>
              <ThemeToggle />
            </div>
          </div>
        </div>

        <div className="flex-1 relative min-h-[30vh]">
          <ErrorBoundary label="TACTICAL MAP">
            <TacticalMap events={visibleEvents} center={initialCenter} runId={activeRunId} currentStep={currentStep} allSteps={activeSteps} onStepSelect={setCurrentStep} />
          </ErrorBoundary>
        </div>

        {/* Desktop: Always block. Mobile: Block if mobileTab === 'events' */}
        <div className={`border-t border-white/10 flex-col lg:flex shrink-0 lg:h-[300px] overflow-hidden ${mobileTab === "events" ? "flex flex-1 min-h-0" : "hidden"}`}>
          {/* View toggle tabs */}
          <div className="flex border-b border-white/5 shrink-0">
            <button
              type="button"
              onClick={() => setEventView("feed")}
              className={`px-4 py-1.5 font-mono text-[9px] tracking-[0.22em] transition ${
                eventView === "feed"
                  ? "border-b-2 border-kn-info text-kn-info"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              FEED
            </button>
            <button
              type="button"
              onClick={() => setEventView("timeline")}
              className={`px-4 py-1.5 font-mono text-[9px] tracking-[0.22em] transition ${
                eventView === "timeline"
                  ? "border-b-2 border-kn-info text-kn-info"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              TIMELINE
            </button>
            <button
              type="button"
              onClick={() => setEventView("causality")}
              className={`px-4 py-1.5 font-mono text-[9px] tracking-[0.22em] transition ${
                eventView === "causality"
                  ? "border-b-2 border-kn-info text-kn-info"
                  : "text-gray-500 hover:text-gray-300"
              }`}
            >
              CAUSALITY
            </button>
          </div>

          <div className="flex-1 overflow-hidden relative">
            {eventView === "feed" ? (
              <ErrorBoundary label="EVENT FEED">
                <EventFeed events={visibleEvents} simTime={currentSimTime} />
              </ErrorBoundary>
            ) : eventView === "causality" ? (
              <ErrorBoundary label="CAUSALITY GRAPH">
                <CausalityGraph steps={activeSteps} />
              </ErrorBoundary>
            ) : (
              <div className="h-full">
                <ErrorBoundary label="EVENT TIMELINE">
                  <EventTimeline
                    events={activeSteps}
                    currentStep={currentStep}
                    onStepSelect={setCurrentStep}
                  />
                </ErrorBoundary>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Column (Chat Panel) */}
      <div className={`lg:block overflow-hidden ${mobileTab === "chat" ? "flex-1 min-h-0 block" : "hidden"}`}>
        <ErrorBoundary label="CHAT PANEL">
          <ChatPanel
            messages={chatMessages}
            onSend={handleChatSend}
            disabled={!activeRunId || (mode === "live" && sim.phase !== "simulating" && sim.phase !== "complete")}
          />
        </ErrorBoundary>
      </div>

      {/* Mobile Tab Bar */}
      <div className="flex lg:hidden shrink-0 border-t border-white/10 bg-kn-surface">
        <button
          onClick={() => setMobileTab("events")}
          className={`flex-1 py-3 text-center font-mono text-[10px] tracking-[0.2em] transition ${
            mobileTab === "events" ? "bg-kn-info/10 text-kn-info border-t-2 border-kn-info" : "text-gray-500 border-t-2 border-transparent"
          }`}
        >
          EVENTS
        </button>
        <button
          onClick={() => setMobileTab("chat")}
          className={`flex-1 py-3 text-center border-l border-white/10 font-mono text-[10px] tracking-[0.2em] transition ${
            mobileTab === "chat" ? "bg-kn-info/10 text-kn-info border-t-2 border-kn-info" : "text-gray-500 border-t-2 border-transparent"
          }`}
        >
          ANALYSIS
        </button>
      </div>

      <div className="lg:col-span-2 shrink-0">
        <TimelineScrubber
          currentStep={currentStep}
          totalSteps={activeSteps.length}
          onStepChange={setCurrentStep}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((prev) => !prev)}
          speedLabel={playbackSpeeds[speedIndex].label}
          onCycleSpeed={() => setSpeedIndex((prev) => (prev + 1) % playbackSpeeds.length)}
        />
      </div>

      {showRunSelector ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRunSelector(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowRunSelector(false);
          }}
        >
          <div className="relative rounded border border-white/10 bg-[var(--kn-bg)] p-6 shadow-2xl">
            <div className="pointer-events-none absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-kn-info" />
            <div className="pointer-events-none absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-kn-info" />
            <div className="pointer-events-none absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-kn-info" />
            <div className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-kn-info" />

            <p className="mb-4 font-sans text-sm tracking-[0.3em] text-kn-info">SELECT RUNS TO COMPARE</p>
            <div className="flex gap-4 mb-4">
              <div>
                <label className="block mb-1 font-mono text-[9px] tracking-[0.22em] text-kn-warning">RUN A</label>
                <select
                  value={compareSelection.a}
                  onChange={(e) => setCompareSelection((prev) => ({ ...prev, a: e.target.value }))}
                  className="rounded border border-white/10 bg-kn-surface px-3 py-1.5 font-mono text-xs text-gray-300 outline-none"
                >
                  {availableRunIds.map((rid) => (
                    <option key={rid} value={rid}>
                      {rid.slice(0, 8)}...
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-mono text-[9px] tracking-[0.22em] text-kn-friendly">RUN B</label>
                <select
                  value={compareSelection.b}
                  onChange={(e) => setCompareSelection((prev) => ({ ...prev, b: e.target.value }))}
                  className="rounded border border-white/10 bg-kn-surface px-3 py-1.5 font-mono text-xs text-gray-300 outline-none"
                >
                  {availableRunIds.map((rid) => (
                    <option key={rid} value={rid}>
                      {rid.slice(0, 8)}...
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowRunSelector(false)}
                className="rounded-full border border-white/10 px-4 py-1.5 font-mono text-[10px] tracking-[0.22em] text-gray-400 hover:text-gray-200 transition"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  if (compareSelection.a !== compareSelection.b) {
                    setShowRunSelector(false);
                    setShowComparison(true);
                  }
                }}
                disabled={compareSelection.a === compareSelection.b}
                className="rounded-full border border-kn-info/30 bg-kn-info/10 px-4 py-1.5 font-mono text-[10px] tracking-[0.22em] text-kn-info disabled:border-gray-800 disabled:text-gray-600 hover:border-kn-info/60 transition"
              >
                COMPARE
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showComparison && compareSelection.a && compareSelection.b ? (
        <BranchComparison
          runA={compareSelection.a}
          runB={compareSelection.b}
          onClose={() => setShowComparison(false)}
        />
      ) : null}

      {showOutcome && activePhase === "complete" ? (
        <OutcomeSummary
          events={activeSteps}
          scenarioPrompt={scenario?.prompt_text || "UNKNOWN SCENARIO"}
          onDismiss={() => setShowOutcome(false)}
          onFork={activeRunId ? () => {
            setShowOutcome(false);
            handleChatSend("Fork this simulation from the last step and replay with different parameters");
          } : undefined}
        />
      ) : null}

      <ScenarioDeleteDialog
        open={showDeleteDialog}
        title={scenario?.prompt_text || "Delete scenario"}
        description="This will remove the scenario and all associated simulation runs, chat history, events, tactical layers, and reports. The action cannot be undone."
        confirmLabel="DELETE SCENARIO"
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) {
            setShowDeleteDialog(false);
          }
        }}
        onConfirm={handleDelete}
      />

      {showHistory ? (
        <HistoryPanel scenarioId={id} onClose={() => setShowHistory(false)} />
      ) : null}
    </div>
  );
}
