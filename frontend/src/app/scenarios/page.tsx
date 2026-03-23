"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ScenarioDeleteDialog from "@/components/ScenarioDeleteDialog";
import ThemeToggle from "@/components/ThemeToggle";
import DifficultyBadge from "@/components/DifficultyBadge";
import { useToasts } from "@/hooks/useToasts";
import { cloneScenario, deleteScenario, listScenarios } from "@/lib/api";
import type { Scenario } from "@/lib/types";

export default function ScenarioLibraryPage() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Scenario | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [cloningId, setCloningId] = useState<string | null>(null);
  const [compareSelection, setCompareSelection] = useState<Set<string>>(new Set());
  const { success, error: pushError } = useToasts();

  useEffect(() => {
    listScenarios()
      .then(setScenarios)
      .catch(() => setScenarios([]));
  }, []);

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    try {
      await deleteScenario(deleteTarget.id);
      setScenarios((prev) => prev.filter((scenario) => scenario.id !== deleteTarget.id));
      setCompareSelection((prev) => {
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      success({
        title: "Scenario deleted",
        message: "The scenario and all associated simulation data were removed.",
      });
      setDeleteTarget(null);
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

  const handleClone = async (scenario: Scenario) => {
    if (cloningId) return;
    setCloningId(scenario.id);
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
      setCloningId(null);
    }
  };

  const toggleCompareSelection = (id: string) => {
    setCompareSelection((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < 4) {
        next.add(id);
      }
      return next;
    });
  };

  const handleCompareSelected = () => {
    const ids = Array.from(compareSelection).join(",");
    router.push(`/compare?scenarios=${ids}`);
  };

  return (
    <div className="hud-shell scanlines min-h-screen bg-[var(--kn-bg)] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Link href="/" className="font-mono text-xs tracking-[0.22em] text-kn-info hover:text-white">
              &larr; BACK TO GLOBE
            </Link>
            <p className="hud-kicker mt-6 text-kn-warning">Scenario Library</p>
            <h1 className="mt-4 text-3xl font-semibold text-[var(--kn-text)] md:text-5xl">Persisted runs and branch history</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--kn-muted)]">
              Browse all scenarios, reopen completed playbacks, inspect forked branches, and clean up stale runs.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {compareSelection.size >= 2 && (
              <button
                type="button"
                onClick={handleCompareSelected}
                className="rounded-full border border-kn-friendly/40 bg-kn-friendly/10 px-4 py-2 text-[10px] font-mono tracking-[0.24em] text-kn-friendly transition hover:border-kn-friendly/60 hover:bg-kn-friendly/20"
              >
                COMPARE SELECTED ({compareSelection.size})
              </button>
            )}
            <Link
              href="/compare"
              className="rounded-full border border-kn-info/30 px-4 py-2 text-[10px] font-mono tracking-[0.24em] text-kn-info transition hover:border-kn-info/60 hover:text-white"
            >
              COMPARE
            </Link>
            <Link
              href="/settings"
              className="rounded-full border border-kn-warning/30 px-4 py-2 text-[10px] font-mono tracking-[0.24em] text-kn-warning transition hover:border-kn-highlight/40 hover:text-kn-highlight"
            >
              OPEN SETTINGS
            </Link>
            <ThemeToggle />
          </div>
        </div>

        {/* Selection hint */}
        {scenarios.length > 1 && (
          <div className="mb-4 flex items-center gap-2">
            <span className="font-mono text-[9px] tracking-[0.2em] text-gray-600">
              SELECT 2-4 SCENARIOS TO COMPARE
            </span>
            {compareSelection.size > 0 && compareSelection.size < 2 && (
              <span className="font-mono text-[9px] tracking-[0.2em] text-kn-warning">
                -- SELECT {2 - compareSelection.size} MORE
              </span>
            )}
            {compareSelection.size >= 4 && (
              <span className="font-mono text-[9px] tracking-[0.2em] text-kn-warning">
                -- MAX REACHED
              </span>
            )}
          </div>
        )}

        <div className="grid gap-4">
          {scenarios.length > 0 ? (
            scenarios.map((scenario, index) => {
              const isSelected = compareSelection.has(scenario.id);
              return (
                <div
                  key={scenario.id}
                  className={`hud-panel rounded-[28px] p-5 transition ${
                    isSelected
                      ? "border-kn-friendly/40 bg-kn-friendly/[0.03]"
                      : "hover:border-kn-info/30"
                  }`}
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    {/* Checkbox + content */}
                    <div className="flex min-w-0 flex-1 gap-3">
                      {/* HUD-styled checkbox */}
                      <button
                        type="button"
                        onClick={() => toggleCompareSelection(scenario.id)}
                        className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${
                          isSelected
                            ? "border-kn-friendly bg-kn-friendly/20 text-kn-friendly"
                            : "border-white/20 bg-transparent text-transparent hover:border-kn-friendly/40"
                        }`}
                        title={isSelected ? "Deselect for comparison" : "Select for comparison"}
                      >
                        {isSelected && (
                          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </button>

                      <Link href={`/scenario/${scenario.id}`} className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] tracking-[0.22em] text-gray-500">
                            BRANCH {index + 1}
                          </span>
                          <span className="rounded-full border border-kn-friendly/20 bg-kn-friendly/10 px-3 py-1 font-mono text-[10px] tracking-[0.22em] text-kn-friendly">
                            {scenario.status.toUpperCase()}
                          </span>
                          <DifficultyBadge scenarioId={scenario.id} />
                        </div>
                        <p className="mt-4 text-lg leading-8 text-[var(--kn-text)]">{scenario.prompt_text}</p>
                      </Link>
                    </div>

                    <div className="flex flex-col gap-3 text-left md:min-w-[14rem] md:items-end md:text-right">
                      <Link
                        href={`/scenario/${scenario.id}`}
                        className="rounded-full border border-kn-info/30 px-4 py-2 text-[10px] font-mono tracking-[0.24em] text-kn-info transition hover:border-kn-info/60 hover:text-white"
                      >
                        OPEN
                      </Link>
                      <button
                        type="button"
                        disabled={cloningId === scenario.id}
                        onClick={() => handleClone(scenario)}
                        className="rounded-full border border-kn-info/30 px-4 py-2 text-[10px] font-mono tracking-[0.24em] text-kn-info transition hover:border-kn-info/60 hover:text-white disabled:border-gray-800 disabled:text-gray-600"
                      >
                        {cloningId === scenario.id ? "CLONING" : "CLONE"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(scenario)}
                        className="rounded-full border border-kn-hostile/30 px-4 py-2 text-[10px] font-mono tracking-[0.24em] text-kn-hostile transition hover:border-kn-hostile/60 hover:text-white"
                      >
                        DELETE
                      </button>
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.22em] text-gray-500">TIME RESOLUTION</p>
                        <p className="mt-2 text-sm text-kn-info">{scenario.time_resolution.toUpperCase()}</p>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.22em] text-gray-500">CREATED</p>
                        <p className="mt-2 text-sm text-gray-300">{new Date(scenario.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="hud-panel rounded-[28px] p-6 text-sm text-gray-500">
              No scenarios have been created yet.
            </div>
          )}
        </div>
      </div>

      <ScenarioDeleteDialog
        open={deleteTarget !== null}
        title={deleteTarget ? deleteTarget.prompt_text : ""}
        description="This removes the scenario and all associated simulation runs, chat history, events, tactical layers, and reports. The action cannot be undone."
        confirmLabel="DELETE SCENARIO"
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteTarget(null);
          }
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
