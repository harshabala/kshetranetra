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
  ChatReply,
  OsintEvent
} from './types';
import { AuthManager } from './auth';
import { ApiError, classifyHttpError } from './api-errors';
import { log } from './logger';
import type {
  Scene,
  SharedWargameResponse,
  WargameBranchRequest,
  WargameBranchResponse,
  WargameDecideRequest,
  WargameDetailResponse,
  WargameImageStatusResponse,
  WargameRecapCostEstimate,
  WargameRecapRequestResponse,
  WargameRecapStatusResponse,
  WargamePresetsListResponse,
  WargameSessionsListResponse,
  WargameShareResponse,
  WargameStartRequest,
  WargameStartResponse,
  WargameTurnsResponse,
  LearningCheckPrompt,
  LearningCheckSubmitRequest,
  LearningCheckResponse,
  WargameLearningAggregate,
} from './wargame';


function resolveApiBase(): string {
  if (typeof window !== 'undefined') {
    return '';
  }
  return process.env.NEXT_PUBLIC_API_URL || process.env.BACKEND_URL || 'http://localhost:8000';
}

const API_BASE = resolveApiBase();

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

export async function putApi<T>(endpoint: string, body: unknown, options: RequestInit = {}): Promise<T> {
  try {
    const token = AuthManager.getToken();
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
      body: JSON.stringify(body ?? {}),
      cache: 'no-store',
      credentials: 'include',
      ...options,
    });
    if (!res.ok) {
      log.warn('api', `putApi ${endpoint} ${res.status}`, { status: res.status });
      throw await parseErrorResponse(res);
    }
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    if (!text) return undefined as T;
    return JSON.parse(text) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    log.error('api', `putApi ${endpoint} failed`, { error: String(error) });
    throw new ApiError('Network error — check backend is running.', 'NETWORK', 0);
  }
}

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

export type LLMSettingsResponse = {
  provider: string;
  model: string;
  base_url?: string | null;
  fallback_provider?: string | null;
  fallback_model?: string | null;
  api_key_set: boolean;
  api_key_primary_set?: boolean;
  api_key_secondary_set?: boolean;
  api_key_primary_masked?: string | null;
  api_key_secondary_masked?: string | null;
  config_source?: 'runtime' | 'env';
  engine_ready?: boolean;
  generation_ok?: boolean;
  generation_error?: string | null;
  recognised?: boolean;
  reachable?: boolean;
  reachable_error?: string | null;
  degraded?: boolean;
  active_provider?: string;
  message?: string | null;
};

export const getLLMSettings = () => fetchApi<LLMSettingsResponse>('/api/settings/llm');

export type LLMSettingsUpdate = {
  provider: string;
  model: string;
  api_key_primary?: string;
  api_key_secondary?: string;
  clear_primary?: boolean;
  clear_secondary?: boolean;
  base_url?: string | null;
  fallback_provider?: string | null;
  fallback_model?: string | null;
  clear_fallback?: boolean;
};

export const updateLLMSettings = (body: LLMSettingsUpdate) =>
  putApi<LLMSettingsResponse>('/api/settings/llm', body);

export type LLMModelEntry = {
  id: string;
  display_name: string;
  description?: string | null;
  status?: string | null;
  availability_pct?: number | null;
  detail?: string | null;
  retry_after_s?: number | null;
};

export type LLMCatalogResponse = {
  provider: string;
  key_format: string;
  models: LLMModelEntry[];
  recommended_model?: string | null;
  current_model?: string;
  current_model_status?: {
    status: string;
    availability_pct: number;
    detail?: string | null;
    retry_after_s?: number | null;
  } | null;
  scanned: boolean;
};

export type LLMSettingsTestResponse = LLMSettingsResponse & {
  catalog?: LLMCatalogResponse;
};

export const testLLMSettings = () =>
  postApi<LLMSettingsTestResponse>('/api/settings/llm/test', {});

export const getLLMModels = (scan = false) =>
  fetchApi<LLMCatalogResponse>(`/api/settings/llm/models?scan=${scan ? 'true' : 'false'}`);

export const scanLLMModels = () =>
  postApi<LLMCatalogResponse>('/api/settings/llm/models/scan', {});

export type LLMApplyRecommendedResponse = {
  applied: boolean;
  model: string;
  previous_model?: string;
  message: string;
  status: LLMSettingsResponse;
  catalog: LLMCatalogResponse;
};

export const applyRecommendedLLMModel = () =>
  postApi<LLMApplyRecommendedResponse>('/api/settings/llm/models/apply-recommended', {});

export type ImageSettingsResponse = {
  provider: string;
  api_key_set: boolean;
  api_key_masked?: string | null;
  max_per_session: number;
  config_source?: 'runtime' | 'env';
  recognised?: boolean;
  provider_wired?: boolean;
  status: string;
  media_ready?: boolean;
};

export type ImageSettingsUpdate = {
  provider: string;
  api_key?: string;
  clear_key?: boolean;
};

export const getImageSettings = () => fetchApi<ImageSettingsResponse>('/api/settings/image');

export const updateImageSettings = (body: ImageSettingsUpdate) =>
  putApi<ImageSettingsResponse>('/api/settings/image', body);

export type VideoSettingsResponse = {
  provider: string;
  api_key_set: boolean;
  api_key_masked?: string | null;
  max_clips: number;
  max_per_user_per_day: number;
  config_source?: 'runtime' | 'env';
  recognised?: boolean;
  provider_wired?: boolean;
  status: string;
  media_ready?: boolean;
};

export type VideoSettingsUpdate = {
  provider: string;
  api_key?: string;
  clear_key?: boolean;
};

export const getVideoSettings = () => fetchApi<VideoSettingsResponse>('/api/settings/video');

export const updateVideoSettings = (body: VideoSettingsUpdate) =>
  putApi<VideoSettingsResponse>('/api/settings/video', body);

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

// OSINT
export const fetchOsintEvents = (source_dataset?: string, limit: number = 100) => {
  const params = new URLSearchParams();
  if (source_dataset) params.append('source_dataset', source_dataset);
  params.append('limit', limit.toString());
  return fetchApi<OsintEvent[]>(`/api/osint/events?${params.toString()}`);
};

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

export const applyTemplate = (id: string) =>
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

// Wargame (turn-based interactive play)
export const listWargamePresets = () =>
  fetchApi<WargamePresetsListResponse>('/api/wargame/presets');

export type IntelFreshness = {
  dyad: string;
  label: 'FRESH' | 'STALE' | 'UNAVAILABLE';
  staleness_days: number | null;
  collected_on: string | null;
};

/** Player-safe status; report content and source URLs remain admin-only. */
export const getIntelFreshness = (dyad: string) =>
  fetchApi<IntelFreshness>(`/api/intel/freshness?dyad=${encodeURIComponent(dyad)}`);

export const startWargame = (body: WargameStartRequest) =>
  postApi<WargameStartResponse>('/api/wargame/start', body);

export const decideWargame = (sessionId: string, body: WargameDecideRequest) =>
  postApi<Scene>(`/api/wargame/${sessionId}/decide`, body);

export const getWargame = (sessionId: string) =>
  fetchApi<WargameDetailResponse>(`/api/wargame/${sessionId}`);

export const getWargameTurns = (sessionId: string) =>
  fetchApi<WargameTurnsResponse>(`/api/wargame/${sessionId}/turns`);

export const listWargameSessions = () =>
  fetchApi<WargameSessionsListResponse>('/api/wargame/sessions');

export const getWargameTelemetrySummary = () =>
  fetchApi<{ sessions_with_turns: number; avg_llm_calls: number }>(
    '/api/wargame/telemetry/summary'
  );

export const branchWargame = (sessionId: string, body: WargameBranchRequest) =>
  postApi<WargameBranchResponse>(`/api/wargame/${sessionId}/branch`, body);

export const shareWargame = (sessionId: string) =>
  postApi<WargameShareResponse>(`/api/wargame/${sessionId}/share`, {});

export const fetchSharedWargame = (token: string) =>
  fetchApi<SharedWargameResponse>(`/api/shared/wargame/${token}`);

export const wargameImagePath = (sessionId: string, turn: number, slot: string) =>
  `/api/wargame/${sessionId}/image/${turn}/${slot}`;

export const getWargameImageStatus = (sessionId: string, turn: number) =>
  fetchApi<WargameImageStatusResponse>(
    `/api/wargame/${sessionId}/images/status?turn=${turn}`
  );

export async function fetchWargameImage(
  sessionId: string,
  turn: number,
  slot: string
): Promise<Blob> {
  const token = AuthManager.getToken();
  const res = await fetch(`${API_BASE}${wargameImagePath(sessionId, turn, slot)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(`Wargame image not ready (${res.status})`);
  }
  return res.blob();
}

export const getWargameRecapEstimate = (sessionId: string) =>
  fetchApi<WargameRecapCostEstimate>(`/api/wargame/${sessionId}/recap/estimate`);

export const getWargameRecapStatus = (sessionId: string) =>
  fetchApi<WargameRecapStatusResponse>(`/api/wargame/${sessionId}/recap/status`);

export const requestWargameRecap = (sessionId: string) =>
  postApi<WargameRecapRequestResponse>(`/api/wargame/${sessionId}/recap`, {});

export const wargameRecapVideoPath = (sessionId: string) =>
  `/api/wargame/${sessionId}/recap/video`;

export async function fetchWargameRecapVideo(sessionId: string): Promise<Blob> {
  const token = AuthManager.getToken();
  const res = await fetch(`${API_BASE}${wargameRecapVideoPath(sessionId)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(`Wargame recap not ready (${res.status})`);
  }
  return res.blob();
}

export const getWargameLearningCheck = (sessionId: string) =>
  fetchApi<LearningCheckPrompt>(`/api/wargame/${sessionId}/learning-check`);

export const submitWargameLearningCheck = (
  sessionId: string,
  payload: LearningCheckSubmitRequest
) =>
  postApi<LearningCheckResponse>(
    `/api/wargame/${sessionId}/learning-check`,
    payload
  );

export const getWargameLearningAggregate = () =>
  fetchApi<WargameLearningAggregate[]>('/api/admin/wargame-learning');

// Backward Compatibility Aliases

export const fetchScenarios = listScenarios;
export const fetchPlayback = getScenarioPlayback;
