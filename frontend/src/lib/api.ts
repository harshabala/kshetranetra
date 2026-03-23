import type {
  ApiMapLayerData,
  BranchComparisonResponse,
  ChangeLogEntry,
  ChatHistoryMessage,
  ChatReply,
  CountryInventoryDetail,
  CountryInventoryOverview,
  CreateAnnotation,
  CreateDrawing,
  ForceComparisonResponse,
  MapAnnotation,
  MapDrawing,
  MilitaryBase,
  RunReport,
  Scenario,
  ScenarioPlayback,
  ScenarioTemplate,
  ShareResponse,
  SharedBriefing,
} from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function createScenario(prompt: string): Promise<{ id: string; status: string }> {
  const res = await fetch(`${API_URL}/api/scenarios`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  return res.json();
}

export async function getScenario(id: string): Promise<Scenario> {
  const res = await fetch(`${API_URL}/api/scenarios/${id}`);
  return res.json();
}

export async function listScenarios(): Promise<Scenario[]> {
  const res = await fetch(`${API_URL}/api/scenarios`);
  return res.json();
}

export async function cloneScenario(id: string): Promise<Scenario> {
  const res = await fetch(`${API_URL}/api/scenarios/${id}/clone`, {
    method: "POST",
  });
  if (!res.ok) {
    throw new Error(`Failed to clone scenario: ${res.statusText}`);
  }
  return res.json();
}

export async function deleteScenario(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/scenarios/${id}`, {
    method: "DELETE",
  });

  if (!res.ok && res.status !== 204) {
    throw new Error(`Failed to delete scenario: ${res.statusText}`);
  }
}

export async function getScenarioPlayback(id: string): Promise<ScenarioPlayback> {
  const res = await fetch(`${API_URL}/api/scenarios/${id}/playback`);
  return res.json();
}

export async function getRunEvents(runId: string, fromStep = 0) {
  const res = await fetch(`${API_URL}/api/runs/${runId}/events?from_step=${fromStep}`);
  return res.json();
}

export async function sendChatMessage(runId: string, message: string): Promise<ChatReply> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  return res.json();
}

export async function getChatHistory(runId: string): Promise<ChatHistoryMessage[]> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/chat`);
  return res.json();
}

export async function getRunReport(runId: string): Promise<RunReport> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/report`);
  return res.json();
}

export async function downloadPdfReport(runId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/report/pdf`);
  if (!res.ok) {
    throw new Error(`PDF export failed: ${res.statusText}`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `kshetranetra-report-${runId}.pdf`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function downloadReplay(runId: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/replay`);
  if (!res.ok) {
    throw new Error(`Replay export failed: ${res.statusText}`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  const disposition = res.headers.get("Content-Disposition") || "";
  const filenameMatch = disposition.match(/filename="(.+?)"/);
  anchor.download = filenameMatch ? filenameMatch[1] : `kshetranetra-replay-${runId}.html`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function compareRuns(runA: string, runB: string): Promise<BranchComparisonResponse> {
  const res = await fetch(`${API_URL}/api/runs/compare?run_a=${runA}&run_b=${runB}`);
  return res.json();
}

export async function fetchMapLayers(runId: string, stepNumber: number): Promise<ApiMapLayerData> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/layers/${stepNumber}`);
  return res.json();
}

export async function getLLMSettings() {
  const res = await fetch(`${API_URL}/api/settings/llm`);
  return res.json();
}

export async function shareRun(runId: string): Promise<ShareResponse> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/share`, {
    method: "POST",
  });
  return res.json();
}

export interface AnalyticsOverview {
  total_scenarios: number;
  total_runs: number;
  total_events: number;
  completed_runs: number;
  avg_events_per_run: number;
  event_type_breakdown: Record<string, number>;
  country_involvement: { country: string; count: number }[];
  runs_by_status: Record<string, number>;
  recent_scenarios: { id: string; prompt_text: string; created_at: string; status: string }[];
}

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const res = await fetch(`${API_URL}/api/analytics/overview`);
  return res.json();
}

export async function fetchSharedBriefing(token: string): Promise<SharedBriefing> {
  const res = await fetch(`${API_URL}/api/shared/${token}`);
  if (!res.ok) {
    throw new Error("Shared briefing not found");
  }
  return res.json();
}

export async function getAnnotations(runId: string): Promise<MapAnnotation[]> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/annotations`);
  return res.json();
}

export async function createAnnotation(runId: string, data: CreateAnnotation): Promise<MapAnnotation> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/annotations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Failed to create annotation: ${res.statusText}`);
  }
  return res.json();
}

export async function deleteAnnotation(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/annotations/${id}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Failed to delete annotation: ${res.statusText}`);
  }
}

// ── Drawings ────────────────────────────────────────────────────────

export async function getDrawings(runId: string): Promise<MapDrawing[]> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/drawings`);
  return res.json();
}

export async function createDrawing(runId: string, data: CreateDrawing): Promise<MapDrawing> {
  const res = await fetch(`${API_URL}/api/runs/${runId}/drawings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Failed to create drawing: ${res.statusText}`);
  }
  return res.json();
}

export async function deleteDrawing(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/drawings/${id}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Failed to delete drawing: ${res.statusText}`);
  }
}

// ── Templates ───────────────────────────────────────────────────────

export async function getTemplates(tag?: string): Promise<ScenarioTemplate[]> {
  const params = tag ? `?tag=${encodeURIComponent(tag)}` : "";
  const res = await fetch(`${API_URL}/api/templates${params}`);
  return res.json();
}

export async function createTemplate(data: {
  name: string;
  description?: string;
  prompt_text: string;
  time_resolution?: string;
  tags?: string[];
}): Promise<ScenarioTemplate> {
  const res = await fetch(`${API_URL}/api/templates`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error(`Failed to create template: ${res.statusText}`);
  }
  return res.json();
}

export async function useTemplate(id: string): Promise<{ id: string; status: string }> {
  const res = await fetch(`${API_URL}/api/templates/${id}/use`, {
    method: "POST",
  });
  if (!res.ok) {
    throw new Error(`Failed to use template: ${res.statusText}`);
  }
  return res.json();
}

export async function deleteTemplate(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/templates/${id}`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 204) {
    throw new Error(`Failed to delete template: ${res.statusText}`);
  }
}

// ── Changelog ────────────────────────────────────────────────────

export async function getScenarioHistory(scenarioId: string): Promise<ChangeLogEntry[]> {
  const res = await fetch(`${API_URL}/api/scenarios/${scenarioId}/history`);
  if (!res.ok) {
    throw new Error(`Failed to fetch scenario history: ${res.statusText}`);
  }
  return res.json();
}

// ── Admin ────────────────────────────────────────────────────────

export interface IngestionStatusEntry {
  source: string;
  entity_key: string;
  status: string;
  last_pull: string | null;
  error: string | null;
}

export async function bulkDeleteScenarios(ids: string[]): Promise<void> {
  const res = await fetch(`${API_URL}/api/admin/scenarios/bulk-delete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ scenario_ids: ids }),
  });
  if (!res.ok) {
    throw new Error(`Bulk delete failed: ${res.statusText}`);
  }
}

export async function getIngestionStatus(): Promise<IngestionStatusEntry[]> {
  const res = await fetch(`${API_URL}/api/admin/ingestion-status`);
  if (!res.ok) {
    throw new Error(`Failed to fetch ingestion status: ${res.statusText}`);
  }
  return res.json();
}

export async function triggerRefresh(source?: string): Promise<void> {
  const url = source
    ? `${API_URL}/api/admin/refresh/${encodeURIComponent(source)}`
    : `${API_URL}/api/admin/refresh`;
  const res = await fetch(url, { method: "POST" });
  if (!res.ok) {
    throw new Error(`Refresh failed: ${res.statusText}`);
  }
}

export async function getHealthStatus(): Promise<{ status: string; database: string }> {
  const res = await fetch(`${API_URL}/api/health`);
  return res.json();
}

// ── Inventory / Arsenal ─────────────────────────────────────────

export async function getInventoryOverview(): Promise<CountryInventoryOverview[]> {
  const res = await fetch(`${API_URL}/api/inventory`);
  return res.json();
}

export async function getBases(type?: string, country?: string): Promise<MilitaryBase[]> {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (country) params.set("country", country);
  const qs = params.toString();
  const res = await fetch(`${API_URL}/api/bases${qs ? `?${qs}` : ""}`);
  return res.json();
}

export async function getCountryInventory(iso: string): Promise<CountryInventoryDetail> {
  const res = await fetch(`${API_URL}/api/inventory/${encodeURIComponent(iso)}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch inventory: ${res.statusText}`);
  }
  return res.json();
}

export async function compareForces(countries: string[]): Promise<ForceComparisonResponse> {
  const res = await fetch(`${API_URL}/api/inventory/compare?countries=${countries.join(",")}`);
  if (!res.ok) {
    throw new Error(`Failed to compare forces: ${res.statusText}`);
  }
  return res.json();
}
