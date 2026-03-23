"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ScenarioDeleteDialog from "@/components/ScenarioDeleteDialog";
import { useToasts } from "@/hooks/useToasts";
import {
  bulkDeleteScenarios,
  getAnalyticsOverview,
  getHealthStatus,
  getIngestionStatus,
  listScenarios,
  triggerRefresh,
  type AnalyticsOverview,
  type IngestionStatusEntry,
} from "@/lib/api";
import type { Scenario } from "@/lib/types";

/* ── Status colors ─────────────────────────────────────────────── */

const STATUS_COLORS: Record<string, string> = {
  completed: "#00FF88",
  running: "#FF6600",
  failed: "#FF0044",
  draft: "#6b7280",
  success: "#00FF88",
  error: "#FF0044",
  pending: "#FFCC00",
};

type StatusFilter = "all" | "draft" | "completed" | "running" | "failed";

/* ── Main Page ─────────────────────────────────────────────────── */

export default function AdminPage() {
  // Scenario management state
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Ingestion state
  const [ingestionStatus, setIngestionStatus] = useState<IngestionStatusEntry[]>([]);
  const [ingestionError, setIngestionError] = useState<string | null>(null);
  const [refreshingSource, setRefreshingSource] = useState<string | null>(null);

  // System info state
  const [analytics, setAnalytics] = useState<AnalyticsOverview | null>(null);
  const [dbStatus, setDbStatus] = useState<string>("checking");

  const [loading, setLoading] = useState(true);

  const { success, error: pushError, info } = useToasts();

  /* ── Data fetching ───────────────────────────────────────────── */

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [scenarioData, analyticsData] = await Promise.all([
        listScenarios().catch(() => [] as Scenario[]),
        getAnalyticsOverview().catch(() => null),
      ]);
      setScenarios(scenarioData);
      setAnalytics(analyticsData);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchIngestion = useCallback(async () => {
    try {
      const data = await getIngestionStatus();
      setIngestionStatus(data);
      setIngestionError(null);
    } catch (e) {
      setIngestionError(e instanceof Error ? e.message : "Failed to load ingestion status");
      setIngestionStatus([]);
    }
  }, []);

  const fetchHealth = useCallback(async () => {
    try {
      const data = await getHealthStatus();
      setDbStatus(data.database || data.status || "unknown");
    } catch {
      setDbStatus("unreachable");
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    fetchIngestion();
    fetchHealth();
  }, [fetchAllData, fetchIngestion, fetchHealth]);

  /* ── Scenario filtering & sorting ────────────────────────────── */

  const filteredScenarios = scenarios
    .filter((s) => statusFilter === "all" || s.status === statusFilter)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  /* ── Selection helpers ───────────────────────────────────────── */

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredScenarios.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredScenarios.map((s) => s.id)));
    }
  };

  const allSelected = filteredScenarios.length > 0 && selectedIds.size === filteredScenarios.length;

  /* ── Bulk delete ─────────────────────────────────────────────── */

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsDeleting(true);
    try {
      await bulkDeleteScenarios(Array.from(selectedIds));
      success({
        title: "Scenarios deleted",
        message: `${selectedIds.size} scenario(s) removed successfully.`,
      });
      setSelectedIds(new Set());
      setShowDeleteModal(false);
      await fetchAllData();
    } catch (e) {
      pushError({
        title: "Bulk delete failed",
        message: e instanceof Error ? e.message : "An unknown error occurred",
        persistent: true,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  /* ── Refresh handlers ────────────────────────────────────────── */

  const handleRefresh = async (source?: string) => {
    const label = source || "all sources";
    setRefreshingSource(source || "__all__");
    try {
      await triggerRefresh(source);
      info({ title: "Refresh queued", message: `Refresh queued for ${label}` });
      await fetchIngestion();
    } catch (e) {
      pushError({
        title: "Refresh failed",
        message: e instanceof Error ? e.message : "Failed to trigger refresh",
      });
    } finally {
      setRefreshingSource(null);
    }
  };

  /* ── Ingestion: last pull timestamp ──────────────────────────── */

  const lastEnrichment = ingestionStatus.reduce<string | null>((latest, entry) => {
    if (!entry.last_pull) return latest;
    if (!latest) return entry.last_pull;
    return new Date(entry.last_pull) > new Date(latest) ? entry.last_pull : latest;
  }, null);

  /* ── Render ──────────────────────────────────────────────────── */

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0a0a" }}>
        <p className="font-mono text-[#00FF88] animate-pulse tracking-widest">LOADING ADMIN CONSOLE...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-6 py-10" style={{ background: "#0a0a0a", color: "#e5e7eb" }}>
      <div className="mx-auto max-w-6xl">
        {/* ── Header ─────────────────────────────────────────────── */}
        <div className="mb-10 flex items-center gap-4">
          <Link
            href="/"
            className="font-mono text-sm text-gray-500 hover:text-[#00FF88] transition-colors"
          >
            &larr; HOME
          </Link>
          <div className="flex-1" />
          <h1
            className="font-mono text-xl uppercase tracking-[0.25em]"
            style={{ color: "#00FF88" }}
          >
            Admin Console // KshetraNetra
          </h1>
          <div className="flex-1" />
          <div className="w-20" />
        </div>

        {/* ════════════════════════════════════════════════════════ */}
        {/* SECTION 1 — Scenario Management                        */}
        {/* ════════════════════════════════════════════════════════ */}
        <section className="mb-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
              Scenario Management
            </h2>
            <div className="flex items-center gap-3">
              {/* Status filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as StatusFilter);
                  setSelectedIds(new Set());
                }}
                className="rounded border border-white/10 bg-black/60 px-3 py-1.5 font-mono text-xs text-gray-300 outline-none focus:border-[#00FF88]/40"
              >
                <option value="all">ALL STATUSES</option>
                <option value="draft">DRAFT</option>
                <option value="completed">COMPLETED</option>
                <option value="running">RUNNING</option>
                <option value="failed">FAILED</option>
              </select>

              {/* Bulk delete button */}
              <button
                type="button"
                disabled={selectedIds.size === 0}
                onClick={() => setShowDeleteModal(true)}
                className="rounded border border-kn-hostile/30 bg-kn-hostile/10 px-4 py-1.5 font-mono text-xs tracking-wider text-kn-hostile transition hover:border-kn-hostile/60 hover:bg-kn-hostile/20 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                DELETE SELECTED ({selectedIds.size})
              </button>
            </div>
          </div>

          <div
            className="rounded-lg border overflow-hidden"
            style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)" }}
          >
            {filteredScenarios.length === 0 ? (
              <div className="px-6 py-10 text-center font-mono text-sm text-gray-600">
                {scenarios.length === 0
                  ? "No scenarios found."
                  : "No scenarios match the selected filter."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-left text-gray-500 text-xs uppercase tracking-wider">
                      <th className="px-4 py-3 w-10">
                        <button
                          type="button"
                          onClick={toggleSelectAll}
                          className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                            allSelected
                              ? "border-[#00FF88] bg-[#00FF88]/20 text-[#00FF88]"
                              : "border-white/20 bg-transparent text-transparent hover:border-[#00FF88]/40"
                          }`}
                          title={allSelected ? "Deselect all" : "Select all"}
                        >
                          {allSelected && (
                            <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                      </th>
                      <th className="px-4 py-3">Prompt</th>
                      <th className="px-4 py-3 w-28">Status</th>
                      <th className="px-4 py-3 w-44">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredScenarios.map((s) => {
                      const isSelected = selectedIds.has(s.id);
                      const statusColor = STATUS_COLORS[s.status] || "#6b7280";
                      return (
                        <tr
                          key={s.id}
                          className={`border-b border-white/5 transition-colors ${
                            isSelected ? "bg-[#00FF88]/[0.03]" : "hover:bg-white/[0.02]"
                          }`}
                        >
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => toggleSelect(s.id)}
                              className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                                isSelected
                                  ? "border-[#00FF88] bg-[#00FF88]/20 text-[#00FF88]"
                                  : "border-white/20 bg-transparent text-transparent hover:border-[#00FF88]/40"
                              }`}
                            >
                              {isSelected && (
                                <svg className="h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-gray-300 max-w-md truncate">
                            {s.prompt_text.length > 90
                              ? s.prompt_text.slice(0, 90) + "..."
                              : s.prompt_text}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-wider"
                              style={{
                                background: `${statusColor}20`,
                                color: statusColor,
                                border: `1px solid ${statusColor}40`,
                              }}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs">
                            {new Date(s.created_at).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════ */}
        {/* SECTION 2 — Data Ingestion Status                       */}
        {/* ════════════════════════════════════════════════════════ */}
        <section className="mb-12">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500">
              Data Ingestion Status
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={refreshingSource !== null}
                onClick={() => handleRefresh()}
                className="rounded border border-[#00FF88]/30 bg-[#00FF88]/10 px-4 py-1.5 font-mono text-xs tracking-wider text-[#00FF88] transition hover:border-[#00FF88]/60 hover:bg-[#00FF88]/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {refreshingSource === "__all__" ? "REFRESHING..." : "REFRESH ALL"}
              </button>
              {["world_bank", "news", "conflict"].map((src) => (
                <button
                  key={src}
                  type="button"
                  disabled={refreshingSource !== null}
                  onClick={() => handleRefresh(src)}
                  className="rounded border border-white/10 px-3 py-1.5 font-mono text-[10px] tracking-wider text-gray-400 transition hover:border-[#FFCC00]/30 hover:text-[#FFCC00] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {refreshingSource === src
                    ? "..."
                    : `REFRESH ${src.toUpperCase().replace("_", " ")}`}
                </button>
              ))}
            </div>
          </div>

          <div
            className="rounded-lg border overflow-hidden"
            style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)" }}
          >
            {ingestionError ? (
              <div className="px-6 py-10 text-center font-mono text-sm text-kn-hostile">
                {ingestionError}
              </div>
            ) : ingestionStatus.length === 0 ? (
              <div className="px-6 py-10 text-center font-mono text-sm text-gray-600">
                No ingestion data available.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full font-mono text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-left text-gray-500 text-xs uppercase tracking-wider">
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Entity Key</th>
                      <th className="px-4 py-3 w-28">Status</th>
                      <th className="px-4 py-3 w-44">Last Pull</th>
                      <th className="px-4 py-3">Error</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ingestionStatus.map((entry, i) => {
                      const color = STATUS_COLORS[entry.status] || "#6b7280";
                      return (
                        <tr
                          key={`${entry.source}-${entry.entity_key}-${i}`}
                          className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="px-4 py-3 text-gray-300">{entry.source}</td>
                          <td className="px-4 py-3 text-gray-400">{entry.entity_key}</td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-block rounded px-2 py-0.5 text-[10px] uppercase tracking-wider"
                              style={{
                                background: `${color}20`,
                                color,
                                border: `1px solid ${color}40`,
                              }}
                            >
                              {entry.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-500 text-xs">
                            {entry.last_pull
                              ? new Date(entry.last_pull).toLocaleString()
                              : "Never"}
                          </td>
                          <td className="px-4 py-3 text-kn-hostile text-xs max-w-xs truncate">
                            {entry.error || "---"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════════ */}
        {/* SECTION 3 — System Info                                 */}
        {/* ════════════════════════════════════════════════════════ */}
        <section className="mb-12">
          <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-4">
            System Info
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoCard
              label="Total Scenarios"
              value={analytics?.total_scenarios ?? scenarios.length}
              color="#00FF88"
            />
            <InfoCard
              label="Total Runs"
              value={analytics?.total_runs ?? 0}
              color="#0088FF"
            />
            <InfoCard
              label="Total Events"
              value={analytics?.total_events ?? 0}
              color="#FFCC00"
            />
            <InfoCard
              label="Database"
              value={dbStatus.toUpperCase()}
              color={dbStatus === "connected" || dbStatus === "ok" ? "#00FF88" : "#FF0044"}
            />
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              className="rounded-lg border px-5 py-4"
              style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)" }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest text-gray-500 mb-1">
                Last Enrichment Run
              </p>
              <p className="font-mono text-sm text-gray-300">
                {lastEnrichment ? new Date(lastEnrichment).toLocaleString() : "No data"}
              </p>
            </div>
            <div
              className="rounded-lg border px-5 py-4"
              style={{ background: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.08)" }}
            >
              <p className="font-mono text-[10px] uppercase tracking-widest text-gray-500 mb-1">
                Completed Runs
              </p>
              <p className="font-mono text-sm text-gray-300">
                {analytics?.completed_runs ?? 0} / {analytics?.total_runs ?? 0}
              </p>
            </div>
          </div>
        </section>

        {/* ── Footer ─────────────────────────────────────────────── */}
        <div className="mt-8 text-center font-mono text-xs text-gray-700 tracking-wider">
          KSHETRANETRA ADMIN CONSOLE // SYSTEM OPERATIONAL
        </div>
      </div>

      {/* ── Bulk Delete Confirmation Modal ────────────────────── */}
      <ScenarioDeleteDialog
        open={showDeleteModal}
        title={`Delete ${selectedIds.size} scenario(s)?`}
        description="CONFIRM DELETION OF SELECTED SCENARIOS? This action cannot be undone. All associated simulation runs, chat history, events, and reports will be permanently removed."
        confirmLabel={`CONFIRM DELETE (${selectedIds.size})`}
        isDeleting={isDeleting}
        onCancel={() => {
          if (!isDeleting) setShowDeleteModal(false);
        }}
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}

/* ── Info Card Component ─────────────────────────────────────── */

function InfoCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-lg border px-4 py-5"
      style={{
        background: `${color}08`,
        borderColor: `${color}25`,
      }}
    >
      <span className="font-mono text-2xl font-bold" style={{ color }}>
        {value}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-widest text-gray-500">
        {label}
      </span>
    </div>
  );
}
