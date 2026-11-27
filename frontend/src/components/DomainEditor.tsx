'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { authFetchApi, AuthManager } from '@/lib/auth';
import { classifyHttpError } from '@/lib/api-errors';
import { useToasts } from '@/hooks/useToasts';

export interface DomainColumn {
  key: string;
  label: string;
  editable: boolean;
}

interface DomainEditorProps {
  domain: string;
  apiPath: string;
  columns: DomainColumn[];
  idKey: string;
  readOnly?: boolean;
}

type DomainRow = Record<string, unknown>;

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

function formatCellValue(value: unknown): string {
  if (value == null) return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function parseFieldValue(raw: string, original: unknown): unknown {
  const trimmed = raw.trim();
  if (trimmed === '') return original ?? '';
  if (typeof original === 'number') {
    const parsed = Number(trimmed);
    return Number.isNaN(parsed) ? trimmed : parsed;
  }
  if (Array.isArray(original)) {
    return trimmed.split(',').map((part) => part.trim()).filter(Boolean);
  }
  if (typeof original === 'object' && original !== null) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function emptyForm(columns: DomainColumn[]): Record<string, string> {
  return columns.reduce<Record<string, string>>((acc, col) => {
    acc[col.key] = '';
    return acc;
  }, {});
}

async function authDeleteApi(endpoint: string): Promise<void> {
  const token = AuthManager.getToken();
  if (!token) {
    throw new Error('No authentication token found');
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    let detail: string | undefined;
    try {
      const body = await res.json();
      detail = body?.detail ?? body?.message;
      if (typeof detail !== 'string') detail = JSON.stringify(detail);
    } catch {
      detail = res.statusText;
    }
    throw classifyHttpError(res.status, detail);
  }
}

export default function DomainEditor({
  domain,
  apiPath,
  columns,
  idKey,
  readOnly = false,
}: DomainEditorProps) {
  const { success, error: pushError } = useToasts();
  const [rows, setRows] = useState<DomainRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Record<string, string>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<Record<string, string>>(() => emptyForm(columns));
  const [saving, setSaving] = useState(false);

  const listEndpoint = apiPath.endsWith('/') ? apiPath : `${apiPath}/`;
  const createEndpoint = listEndpoint;

  const loadRows = useCallback(async () => {
    try {
      setLoading(true);
      const data = await authFetchApi<DomainRow[]>(listEndpoint);
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load domain data';
      pushError({ title: `${domain.toUpperCase()} LOAD FAILED`, message });
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [domain, listEndpoint, pushError]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const buildPayload = (form: Record<string, string>, row?: DomainRow): DomainRow => {
    const payload: DomainRow = row ? { ...row } : {};
    columns.forEach((col) => {
      if (!col.editable) return;
      const raw = form[col.key];
      if (raw === undefined) return;
      payload[col.key] = parseFieldValue(raw, row?.[col.key]);
    });
    return payload;
  };

  const handleStartEdit = (row: DomainRow) => {
    const id = String(row[idKey] ?? '');
    setEditingId(id);
    setEditForm(
      columns.reduce<Record<string, string>>((acc, col) => {
        acc[col.key] = formatCellValue(row[col.key]);
        if (acc[col.key] === '—') acc[col.key] = '';
        return acc;
      }, {}),
    );
    setShowAddForm(false);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleSaveEdit = async (row: DomainRow) => {
    const id = String(row[idKey] ?? '');
    if (!id) return;

    setSaving(true);
    try {
      const payload = buildPayload(editForm, row);
      await authFetchApi<DomainRow>(`${apiPath}/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      success({ title: `${domain.toUpperCase()} UPDATED`, message: `Record ${id} saved.` });
      setEditingId(null);
      setEditForm({});
      await loadRows();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Update failed';
      pushError({ title: `${domain.toUpperCase()} UPDATE FAILED`, message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: DomainRow) => {
    const id = String(row[idKey] ?? '');
    if (!id) return;
    if (!window.confirm(`Delete ${domain} record "${id}"?`)) return;

    setSaving(true);
    try {
      await authDeleteApi(`${apiPath}/${encodeURIComponent(id)}`);
      success({ title: `${domain.toUpperCase()} DELETED`, message: `Record ${id} removed.` });
      if (editingId === id) handleCancelEdit();
      await loadRows();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed';
      pushError({ title: `${domain.toUpperCase()} DELETE FAILED`, message });
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async () => {
    const idValue = addForm[idKey]?.trim();
    if (!idValue) {
      pushError({ title: 'VALIDATION ERROR', message: `${idKey} is required.` });
      return;
    }

    setSaving(true);
    try {
      const payload = buildPayload(addForm);
      await authFetchApi<DomainRow>(createEndpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      success({ title: `${domain.toUpperCase()} CREATED`, message: `Record ${idValue} added.` });
      setShowAddForm(false);
      setAddForm(emptyForm(columns));
      await loadRows();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Create failed';
      pushError({ title: `${domain.toUpperCase()} CREATE FAILED`, message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-mono text-sm font-normal uppercase tracking-caption-mono-sm text-accent-breeze">
            {domain} Domain
          </h2>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-body-mid">
            API: {apiPath} · {rows.length} records
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setEditingId(null);
              setAddForm(emptyForm(columns));
            }}
            disabled={saving}
            className="border border-hairline/40 bg-accent-breeze/10 px-4 py-2 font-mono text-[11px] font-normal uppercase tracking-caption-mono-sm text-accent-breeze transition-all hover:bg-accent-breeze/20 disabled:opacity-50"
          >
            {showAddForm ? 'Cancel Add' : 'Add New'}
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded border border-hairline bg-canvas font-mono uppercase">
        {loading ? (
          <div className="px-4 py-12 text-center text-[11px] tracking-caption-mono-sm text-accent-breeze animate-pulse">
            LOADING DOMAIN DATA...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-hairline bg-canvas-soft/60">
                <tr>
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className="px-4 py-3 font-normal tracking-tighter text-accent-breeze"
                    >
                      {col.label}
                    </th>
                  ))}
                  {!readOnly && (
                    <th className="px-4 py-3 text-right font-normal tracking-tighter text-accent-breeze">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {showAddForm && !readOnly && (
                  <tr className="bg-accent-breeze/5">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 align-top">
                        {col.editable ? (
                          <input
                            aria-label={`New ${col.label}`}
                            value={addForm[col.key] ?? ''}
                            onChange={(e) =>
                              setAddForm((prev) => ({ ...prev, [col.key]: e.target.value }))
                            }
                            placeholder={col.label}
                            className="w-full min-w-[120px] border border-white/20 bg-canvas-soft/60 px-2 py-1.5 text-[11px] normal-case text-ink focus:border-hairline/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
                          />
                        ) : (
                          <span className="text-body-mid">—</span>
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={handleCreate}
                        disabled={saving}
                        className="border border-hairline/30 px-3 py-1 text-[11px] font-normal text-accent-breeze hover:bg-accent-breeze/10 disabled:opacity-50"
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                )}

                {rows.length > 0 ? (
                  rows.map((row) => {
                    const rowId = String(row[idKey] ?? '');
                    const isEditing = editingId === rowId;

                    return (
                      <tr key={rowId} className="transition-colors hover:bg-white/[0.02]">
                        {columns.map((col) => (
                          <td key={col.key} className="px-4 py-3 align-top normal-case text-body">
                            {isEditing && col.editable ? (
                              <input
                                aria-label={`Edit ${col.label}`}
                                value={editForm[col.key] ?? ''}
                                onChange={(e) =>
                                  setEditForm((prev) => ({ ...prev, [col.key]: e.target.value }))
                                }
                                className="w-full min-w-[120px] border border-white/20 bg-canvas-soft/60 px-2 py-1.5 text-[11px] text-ink focus:border-hairline/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
                              />
                            ) : (
                              <span className="break-all">{formatCellValue(row[col.key])}</span>
                            )}
                          </td>
                        ))}
                        {!readOnly && (
                          <td className="px-4 py-3 text-right">
                            {isEditing ? (
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(row)}
                                  disabled={saving}
                                  className="text-[11px] font-normal text-accent-breeze hover:underline disabled:opacity-50"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={handleCancelEdit}
                                  disabled={saving}
                                  className="text-[11px] font-normal text-body-mid hover:underline disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex justify-end gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(row)}
                                  disabled={saving}
                                  className="text-[11px] font-normal text-accent-breeze hover:underline disabled:opacity-50"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(row)}
                                  disabled={saving}
                                  className="text-[11px] font-normal text-hostile hover:underline disabled:opacity-50"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={columns.length + (readOnly ? 0 : 1)}
                      className="px-4 py-12 text-center italic text-body-mid"
                    >
                      NO RECORDS FOUND
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}