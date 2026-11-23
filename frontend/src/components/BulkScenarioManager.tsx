"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import ScenarioDeleteDialog from "@/components/ScenarioDeleteDialog";
import { useToasts } from "@/hooks/useToasts";
import { bulkDeleteScenarios, deleteScenario, listScenarios } from "@/lib/api";
import type { Scenario } from "@/lib/types";

const PAGE_SIZE = 20;

function formatOwner(scenario: Scenario): string {
  if (scenario.owner_email) {
    return scenario.owner_email;
  }
  if (scenario.user_id) {
    return `${scenario.user_id.slice(0, 8)}…`;
  }
  return "—";
}

function scenariosToCsv(rows: Scenario[]): string {
  const headers = ["id", "prompt_text", "status", "time_resolution", "created_at", "user_id"];
  const escape = (value: string) => {
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const lines = rows.map((scenario) =>
    [
      scenario.id,
      scenario.prompt_text,
      scenario.status,
      scenario.time_resolution,
      scenario.created_at,
      scenario.user_id ?? "",
    ]
      .map((value) => escape(String(value)))
      .join(",")
  );

  return [headers.join(","), ...lines].join("\n");
}

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function CheckboxButton({
  checked,
  onToggle,
  title,
}: {
  checked: boolean;
  onToggle: () => void;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={title}
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition ${ checked ? "border-kn-friendly bg-kn-friendly/20 text-kn-friendly" : "border-white/20 bg-transparent text-transparent hover:border-kn-friendly/40" }`}
    >
      {checked && (
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
    </button>
  );
}

export default function BulkScenarioManager() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[]>([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const { success, error: pushError } = useToasts();

  useEffect(() => {
    listScenarios()
      .then((data) => setScenarios(data))
      .catch(() => setScenarios([]))
      .finally(() => setLoading(false));
  }, []);

  const totalPages = Math.max(1, Math.ceil(scenarios.length / PAGE_SIZE));
  const paginatedScenarios = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return scenarios.slice(start, start + PAGE_SIZE);
  }, [scenarios, currentPage]);

  const pageIds = paginatedScenarios.map((scenario) => scenario.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected = pageIds.some((id) => selectedIds.has(id));

  const selectedScenarios = useMemo(
    () => scenarios.filter((scenario) => selectedIds.has(scenario.id)),
    [scenarios, selectedIds]
  );

  const toggleSelection = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAllPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageIds.forEach((id) => next.delete(id));
      } else {
        pageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleExportSelected = () => {
    if (selectedScenarios.length === 0) {
      return;
    }
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadCsv(scenariosToCsv(selectedScenarios), `scenarios-export-${timestamp}.csv`);
    success({
      title: "Export complete",
      message: `Exported ${selectedScenarios.length} scenario(s) to CSV.`,
    });
  };

  const handleConfirmDelete = async () => {
    if (deleteTargetIds.length === 0) {
      return;
    }

    setIsDeleting(true);
    try {
      if (deleteTargetIds.length === 1) {
        await deleteScenario(deleteTargetIds[0]);
      } else {
        await bulkDeleteScenarios(deleteTargetIds);
      }

      setScenarios((prev) => prev.filter((scenario) => !deleteTargetIds.includes(scenario.id)));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        deleteTargetIds.forEach((id) => next.delete(id));
        return next;
      });

      const count = deleteTargetIds.length;
      success({
        title: count === 1 ? "Scenario deleted" : "Scenarios deleted",
        message:
          count === 1
            ? "The scenario and all associated simulation data were removed."
            : `${count} scenarios and their associated simulation data were removed.`,
      });
      setDeleteTargetIds([]);

      const remainingPages = Math.max(1, Math.ceil((scenarios.length - count) / PAGE_SIZE));
      if (currentPage > remainingPages) {
        setCurrentPage(remainingPages);
      }
    } catch (error) {
      pushError({
        title: "Deletion failed",
        message: error instanceof Error ? error.message : "Failed to delete scenario(s)",
        persistent: true,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const deleteDialogTitle =
    deleteTargetIds.length === 1
      ? scenarios.find((scenario) => scenario.id === deleteTargetIds[0])?.prompt_text ?? "Selected scenario"
      : `${deleteTargetIds.length} scenarios`;

  const deleteDialogDescription =
    deleteTargetIds.length === 1
      ? "This removes the scenario and all associated simulation runs, chat history, events, tactical layers, and reports. The action cannot be undone."
      : `This removes ${deleteTargetIds.length} scenarios and all associated simulation runs, chat history, events, tactical layers, and reports. The action cannot be undone.`;

  if (loading) {
    return (
      <div className="font-mono text-[11px] uppercase tracking-caption-mono-sm text-accent-breeze animate-pulse py-8">
        LOADING_SCENARIOS...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-kn-info/20 bg-kn-info/5 px-4 py-3">
          <span className="font-mono text-[11px] tracking-caption-mono-sm text-kn-info">
            {selectedIds.size} SELECTED
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportSelected}
              className="border border-kn-info/30 px-4 py-2 text-[11px] font-mono tracking-caption-mono-sm text-kn-info transition hover:border-kn-info/60 hover:text-ink"
            >
              EXPORT SELECTED CSV
            </button>
            <button
              type="button"
              onClick={() => setDeleteTargetIds(Array.from(selectedIds))}
              className="border border-kn-hostile/30 bg-kn-hostile/10 px-4 py-2 text-[11px] font-mono tracking-caption-mono-sm text-kn-hostile transition hover:border-kn-hostile/60 hover:bg-kn-hostile/20"
            >
              DELETE SELECTED
            </button>
          </div>
        </div>
      )}

      <div className="overflow-hidden border border-hairline bg-canvas">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-mono text-[11px]">
            <thead>
              <tr className="border-b border-hairline bg-white/5 text-left uppercase tracking-caption-mono-sm text-body-mid">
                <th className="px-4 py-4 w-12">
                  <CheckboxButton
                    checked={allPageSelected}
                    onToggle={toggleSelectAllPage}
                    title={allPageSelected ? "Deselect all on this page" : "Select all on this page"}
                  />
                  {somePageSelected && !allPageSelected && (
                    <span className="sr-only">Some rows selected</span>
                  )}
                </th>
                <th className="px-4 py-4 font-normal">Scenario Name</th>
                <th className="px-4 py-4 font-normal">Owner</th>
                <th className="px-4 py-4 font-normal">Created</th>
                <th className="px-4 py-4 font-normal">Status</th>
                <th className="px-4 py-4 text-right font-normal">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {paginatedScenarios.length > 0 ? (
                paginatedScenarios.map((scenario) => {
                  const isSelected = selectedIds.has(scenario.id);
                  return (
                    <tr key={scenario.id} className="transition hover:bg-white/[0.02]">
                      <td className="px-4 py-4">
                        <CheckboxButton
                          checked={isSelected}
                          onToggle={() => toggleSelection(scenario.id)}
                          title={isSelected ? "Deselect scenario" : "Select scenario"}
                        />
                      </td>
                      <td className="px-4 py-4 align-top">
                        <p className="max-w-xl text-sm normal-case leading-6 text-ink">{scenario.prompt_text}</p>
                        <p className="mt-1 text-[11px] tracking-caption-mono-sm text-body-mid">{scenario.id}</p>
                      </td>
                      <td className="px-4 py-4 align-top text-body normal-case">{formatOwner(scenario)}</td>
                      <td className="px-4 py-4 align-top text-body normal-case">
                        {new Date(scenario.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-4 align-top">
                        <span className="rounded-full border border-kn-friendly/20 bg-kn-friendly/10 px-3 py-1 text-[11px] tracking-caption-mono-sm text-kn-friendly">
                          {scenario.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-4 align-top text-right">
                        <div className="flex flex-col items-end gap-2">
                          <Link
                            href={`/scenario/${scenario.id}`}
                            className="text-[11px] font-normal uppercase tracking-caption-mono-sm text-accent-breeze hover:underline"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetIds([scenario.id])}
                            className="text-[11px] font-normal uppercase tracking-caption-mono-sm text-kn-hostile hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-body-mid italic normal-case">
                    No scenarios found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {scenarios.length > PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-hairline bg-canvas-soft/20 px-4 py-4">
            <div className="text-[11px] text-body-mid">
              PAGE {currentPage} OF {totalPages} · {scenarios.length} TOTAL
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={currentPage === 1}
                className="border border-hairline px-3 py-1 text-[11px] uppercase hover:bg-canvas-soft disabled:opacity-30"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                disabled={currentPage === totalPages}
                className="border border-hairline px-3 py-1 text-[11px] uppercase hover:bg-canvas-soft disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ScenarioDeleteDialog
        open={deleteTargetIds.length > 0}
        title={deleteDialogTitle}
        description={deleteDialogDescription}
        confirmLabel={deleteTargetIds.length === 1 ? "DELETE SCENARIO" : "DELETE SELECTED"}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteTargetIds([]);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}