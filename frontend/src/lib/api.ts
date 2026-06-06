'use client';
import { 
  ApiMapLayerData, 
  MapAnnotation, 
  CreateAnnotation, 
  MapDrawing, 
  CreateDrawing,
  Scenario,
  Run,
  SimulationEvent,
  ScenarioPlayback,
  ForceComparisonResponse,
  CountryInventoryOverview,
  CountryInventoryDetail,
  SharedBriefing,
  MilitaryBase,
  BranchComparisonResponse,
  ChangeLogEntry,
  ChatReply
} from './types';
import { AuthManager } from './auth';
import { ApiError, classifyHttpError } from './api-errors';
import { log } from './logger';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let detail: string | undefined;
  try {
    const body = await res.json();
    detail = body?.detail ?? body?.message;
    if (typeof detail !== 'string') detail = JSON.stringify(detail);
  } catch {
    detail = res.statusText;
  }
  return classifyHttpError(res.status, detail);
}

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = AuthManager.getToken();
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
      cache: 'no-store',
      credentials: 'include',
      ...options,
    });
    if (!res.ok) {
      log.warn('api', `fetchApi ${endpoint} ${res.status}`, { status: res.status });
      throw await parseErrorResponse(res);
    }
    return res.json();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    log.error('api', `fetchApi ${endpoint} failed`, { error: String(error) });
    throw new ApiError(
      'Network error — check backend is running.',
      'NETWORK',
      0
    );
  }
}

export type PublicStats = {
  total_scenarios: number;
  total_runs: number;
  total_events: number;
  completed_runs: number;
  active_theaters: number;
};

export const getPublicStats = () => fetchApi<PublicStats>('/api/stats/public');

export type AnalyticsLive = {
  active_simulations: number;
  total_simulations: number;
  total_scenarios: number;
  registered_users: number;
};

export const getAnalyticsLive = () => fetchApi<AnalyticsLive>('/api/analytics/live');

export async function postApi<T>(endpoint: string, body: any, options: RequestInit = {}): Promise<T> {
  try {
    const token = AuthManager.getToken();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      body: JSON.stringify(body || {}),
      cache: 'no-store',
      credentials: 'include',
      ...options,
    });
    if (!res.ok) {
      log.warn('api', `postApi ${endpoint} ${res.status}`, { status: res.status });
      throw await parseErrorResponse(res);
    }
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    log.error('api', `postApi ${endpoint} failed`, { error: String(error) });
    throw new ApiError('Network error — check backend is running.', 'NETWORK', 0);
  }
}

export async function deleteApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  try {
    const token = AuthManager.getToken();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'DELETE',
      headers: {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      cache: 'no-store',
      credentials: 'include',
      ...options,
    });
    if (!res.ok) {
      log.warn('api', `deleteApi ${endpoint} ${res.status}`, { status: res.status });
      throw await parseErrorResponse(res);
    }
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    log.error('api', `deleteApi ${endpoint} failed`, { error: String(error) });
    throw new ApiError('Network error — check backend is running.', 'NETWORK', 0);
  }
}

// Map Layers & Annotations
export const fetchMapLayers = (runId: string, step: number) => 
  fetchApi<ApiMapLayerData>(`/api/map-layers/${runId}/${step}`);

export const getAnnotations = (runId: string) => 
  fetchApi<MapAnnotation[]>(`/api/annotations/${runId}`);

export const createAnnotation = (runId: string, data: CreateAnnotation) => 
  postApi<MapAnnotation>(`/api/annotations/${runId}`, data);

export const deleteAnnotation = (id: string) => 
  deleteApi<void>(`/api/annotations/${id}`);

export const getDrawings = (runId: string) => 
  fetchApi<MapDrawing[]>(`/api/drawings/${runId}`);

export const createDrawing = (runId: string, data: CreateDrawing) => 
  postApi<MapDrawing>(`/api/drawings/${runId}`, data);

export const deleteDrawing = (id: string) => 
  deleteApi<void>(`/api/drawings/${id}`);

// Scenarios & Runs
export const listScenarios = () => 
  fetchApi<Scenario[]>('/api/scenarios');

export const getScenario = (id: string) => 
  fetchApi<Scenario>(`/api/scenarios/${id}`);

export const deleteScenario = (id: string) => 
  deleteApi<void>(`/api/scenarios/${id}`);

export interface CreateScenarioRequest {
  prompt: string;
  time_resolution?: string;
  tags?: string[];
}

export const createScenario = (body: CreateScenarioRequest) => 
  postApi<Scenario>('/api/scenarios', body);

export const bulkDeleteScenarios = (ids: string[]) => 
  postApi<void>('/api/admin/scenarios/bulk-delete', { scenario_ids: ids });

export const cloneScenario = (id: string) => 
  postApi<Scenario>(`/api/scenarios/${id}/clone`, {});

export const fetchRuns = (scenarioId: string) => 
  fetchApi<Run[]>(`/api/runs?scenario_id=${scenarioId}`);

export const getScenarioPlayback = (id: string) => 
  fetchApi<ScenarioPlayback>(`/api/scenarios/${id}/playback`);

// Inventory & Force Comparison
export const getInventoryOverview = () => 
  fetchApi<CountryInventoryOverview[]>('/api/inventory');

export const getCountryInventory = (iso: string) => 
  fetchApi<CountryInventoryDetail>(`/api/inventory/${iso}`);

export const compareForces = (isos: string[]) => 
  fetchApi<ForceComparisonResponse>(`/api/head-to-head?countries=${isos.join(',')}`);

// Analytics & System
export interface AnalyticsOverview {
  total_scenarios: number;
  total_runs: number;
  total_events: number;
  avg_events_per_run: number;
  completed_runs: number;
  runs_by_status: Record<string, number>;
  event_type_breakdown: Record<string, number>;
  country_involvement: { country: string; count: number }[];
  recent_scenarios: Scenario[];
}

export const getAnalyticsOverview = () => 
  fetchApi<AnalyticsOverview>('/api/analytics/overview');

export const getLLMSettings = () => 
  fetchApi<{
    provider: string;
    model: string;
    api_key_set: boolean;
    engine_ready?: boolean;
    reachable?: boolean;
    reachable_error?: string | null;
  }>('/api/settings/llm');

// Ingestion & Health
export interface IngestionStatusEntry {
  source: string;
  entity_key: string;
  status: string;
  last_pull: string | null;
  error: string | null;
}

export const getIngestionStatus = () => 
  fetchApi<IngestionStatusEntry[]>('/api/admin/ingestion-status');

export const getHealthStatus = () => 
  fetchApi<{ status: string; database?: string }>('/api/health');

export const triggerRefresh = (source?: string) => 
  postApi<void>('/api/admin/refresh', { source });

// Templates
export interface ScenarioTemplate {
  id: string;
  name: string;
  description: string | null;
  prompt_text: string;
  time_resolution: string;
  tags: string[];
  is_builtin: boolean;
  use_count: number;
  created_at: string;
}

export const getTemplates = () => 
  fetchApi<ScenarioTemplate[]>('/api/templates');

export const createTemplate = (data: Partial<ScenarioTemplate>) => 
  postApi<ScenarioTemplate>('/api/templates', data);

export const useTemplate = (id: string) => 
  postApi<Scenario>(`/api/templates/${id}/use`, {});

export const deleteTemplate = (id: string) => 
  deleteApi<void>(`/api/templates/${id}`);

// Shared Briefings
export const fetchSharedBriefing = (token: string) =>
  fetchApi<SharedBriefing>(`/api/shared/${token}`);

// Bases
export const getBases = () =>
  fetchApi<MilitaryBase[]>('/api/bases');

// Comparison
export const compareRuns = (runIds: string[]) => {
  if (!runIds || runIds.length < 2) {
    throw new Error('compareRuns requires at least 2 run IDs');
  }
  return fetchApi<BranchComparisonResponse>(`/api/runs/compare?run_a=${runIds[0]}&run_b=${runIds[1]}`);
};

// Scenario History
export const getScenarioHistory = (scenarioId: string) =>
  fetchApi<ChangeLogEntry[]>(`/api/scenarios/${scenarioId}/history`);

// Live Simulation Chat (requires run_id; graceful if not yet registered)
export const sendChatToRun = (runId: string, message: string) =>
  postApi<ChatReply>(`/api/runs/${runId}/chat`, { message });

// Exports: PDF report (HUD-styled) and self-contained HTML replay
export async function downloadReport(runId: string, kind: 'pdf' | 'replay' = 'pdf'): Promise<void> {
  const token = AuthManager.getToken();
  const url = kind === 'pdf'
    ? `${API_BASE}/api/runs/${runId}/report/pdf`
    : `${API_BASE}/api/runs/${runId}/replay`;
  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(`Export failed (${kind}): ${res.status}`);
  }
  const blob = await res.blob();
  const filename = kind === 'pdf'
    ? `kshetranetra-run-${runId}.pdf`
    : `kshetranetra-replay-${runId}.html`;
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(objectUrl);
}

// Optional single-run fetch (for post-complete details)
export const getRun = (runId: string) => fetchApi<Run>(`/api/runs/${runId}`);
export const getRunEvents = (runId: string) =>
  fetchApi<SimulationEvent[]>(`/api/runs/${runId}/events`);

// Backward Compatibility Aliases
export const fetchScenarios = listScenarios;
export const fetchPlayback = getScenarioPlayback;
