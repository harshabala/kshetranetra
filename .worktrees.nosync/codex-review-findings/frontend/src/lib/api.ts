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
  CountryInventoryDetail
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export interface ApiRequestOptions extends RequestInit {
  auth?: boolean;
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('kshetra_token');
}

function shouldSendJsonBody(body: BodyInit | null | undefined): boolean {
  return body !== undefined && body !== null && !(body instanceof FormData) && !(body instanceof URLSearchParams) && !(body instanceof Blob) && !(body instanceof ArrayBuffer) && !(body instanceof ReadableStream);
}

async function requestApi<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  try {
    const { auth = false, headers, body, cache = 'no-store', ...requestInit } = options;
    const requestHeaders = new Headers(headers);

    if (auth) {
      const token = getAuthToken();
      if (token) {
        requestHeaders.set('Authorization', `Bearer ${token}`);
      }
    }

    if (body !== undefined && body !== null && !requestHeaders.has('Content-Type') && shouldSendJsonBody(body)) {
      requestHeaders.set('Content-Type', 'application/json');
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...requestInit,
      body,
      cache,
      headers: requestHeaders,
    });

    if (!res.ok) throw new Error(`API error: ${res.status}`);

    if (res.status === 204 || res.status === 205) {
      return undefined as T;
    }

    const text = await res.text();
    if (!text) {
      return undefined as T;
    }

    return JSON.parse(text) as T;
  } catch (error) {
    console.error(`Failed to fetch ${endpoint}:`, error);
    throw error;
  }
}

export async function fetchApi<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  return requestApi<T>(endpoint, options);
}

export async function postApi<T>(endpoint: string, body: any, options: ApiRequestOptions = {}): Promise<T> {
  return requestApi<T>(endpoint, {
    ...options,
    method: 'POST',
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}

export async function deleteApi<T>(endpoint: string, options: ApiRequestOptions = {}): Promise<T> {
  return requestApi<T>(endpoint, {
    ...options,
    method: 'DELETE',
  });
}

// Map Layers & Annotations
export const fetchMapLayers = (runId: string, step: number) => 
  fetchApi<ApiMapLayerData>(`/api/runs/${runId}/layers/${step}`);

export const getAnnotations = (runId: string) => 
  fetchApi<MapAnnotation[]>(`/api/runs/${runId}/annotations`);

export const createAnnotation = (runId: string, data: CreateAnnotation) => 
  postApi<MapAnnotation>(`/api/runs/${runId}/annotations`, data);

export const deleteAnnotation = (id: string) => 
  deleteApi<void>(`/api/annotations/${id}`);

export const getDrawings = (runId: string) => 
  fetchApi<MapDrawing[]>(`/api/runs/${runId}/drawings`);

export const createDrawing = (runId: string, data: CreateDrawing) => 
  postApi<MapDrawing>(`/api/runs/${runId}/drawings`, data);

export const deleteDrawing = (id: string) => 
  deleteApi<void>(`/api/drawings/${id}`);

// Scenarios & Runs
export const listScenarios = () => 
  fetchApi<Scenario[]>('/api/scenarios');

export const getScenario = (id: string) => 
  fetchApi<Scenario>(`/api/scenarios/${id}`);

export const deleteScenario = (id: string) => 
  deleteApi<void>(`/api/scenarios/${id}`);

export const bulkDeleteScenarios = (ids: string[]) => 
  postApi<void>('/api/admin/scenarios/bulk-delete', { scenario_ids: ids }, { auth: true });

export const cloneScenario = (id: string) => 
  fetchApi<Scenario>(`/api/scenarios/${id}/clone`, { method: 'POST' });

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
  fetchApi<ForceComparisonResponse>(`/api/inventory/compare?countries=${isos.join(',')}`);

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
  fetchApi<{ provider: string; model: string; api_key_set: boolean }>('/api/settings/llm');

// Ingestion & Health
export interface IngestionStatusEntry {
  source: string;
  entity_type: string;
  entity_key: string;
  status: string;
  last_pulled_at: string;
  records_updated: number;
}

export const getIngestionStatus = () => 
  fetchApi<IngestionStatusEntry[]>('/api/admin/ingestion-status', { auth: true });

export const getHealthStatus = () => 
  fetchApi<{ status: string; database?: string }>('/api/health');

export const triggerRefresh = (source?: string) => 
  source
    ? fetchApi<void>(`/api/admin/refresh/${encodeURIComponent(source)}`, { method: 'POST', auth: true })
    : fetchApi<void>('/api/admin/refresh', { method: 'POST', auth: true });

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
  fetchApi<Scenario>(`/api/templates/${id}/use`, { method: 'POST' });

export const deleteTemplate = (id: string) => 
  deleteApi<void>(`/api/templates/${id}`);

// Shared Briefings
export const fetchSharedBriefing = (token: string) =>
  fetchApi<any>(`/api/shared/${token}`);

// Bases
export const getBases = () =>
  fetchApi<any[]>('/api/bases');

// Comparison
export const compareRuns = (runIds: string[]) =>
  {
    if (runIds.length < 2) {
      throw new Error('At least two runs are required for comparison');
    }
    return fetchApi<any>(`/api/runs/compare?run_a=${runIds[0]}&run_b=${runIds[1]}`);
  };

// Scenario History
export const getScenarioHistory = (scenarioId: string) =>
  fetchApi<any[]>(`/api/scenarios/${scenarioId}/history`);

// Backward Compatibility Aliases
export const fetchScenarios = listScenarios;
export const fetchPlayback = getScenarioPlayback;
