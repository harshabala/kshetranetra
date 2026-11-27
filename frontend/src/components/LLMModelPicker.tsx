'use client';

import { Button } from '@/components/ui/Button';
import type { LLMCatalogResponse } from '@/lib/api';

function statusColor(status: string | null | undefined): string {
  if (status === 'available') return 'bg-accent-breeze';
  if (status === 'rate_limited') return 'bg-accent-sunset';
  if (status === 'quota_exhausted' || status === 'error') return 'bg-hostile';
  return 'bg-canvas-mid';
}

function statusLabel(status: string | null | undefined): string {
  if (status === 'available') return 'Available';
  if (status === 'rate_limited') return 'Rate limited';
  if (status === 'quota_exhausted') return 'Quota exhausted';
  if (status === 'error') return 'Error';
  if (status === 'unsupported') return 'Unsupported';
  return 'Not scanned';
}

export default function LLMModelPicker({
  catalog,
  model,
  onModelChange,
  onScan,
  onApplyRecommended,
  scanning,
  applyingRecommended,
}: {
  catalog: LLMCatalogResponse | null;
  model: string;
  onModelChange: (modelId: string) => void;
  onScan: () => void;
  onApplyRecommended?: () => void;
  scanning: boolean;
  applyingRecommended?: boolean;
}) {
  const models = catalog?.models ?? [];
  const recommended = catalog?.recommended_model;
  const currentStatus = catalog?.current_model_status;
  const showQuotaBanner =
    catalog?.scanned &&
    recommended &&
    (currentStatus?.status === 'quota_exhausted' ||
      currentStatus?.status === 'error' ||
      currentStatus?.status === 'rate_limited');

  return (
    <div className="space-y-4">
      {showQuotaBanner && (
        <div className="rounded-sm border border-hostile/30 bg-hostile/10 p-3 space-y-3">
          <p className="text-xs text-ink">
            {currentStatus?.detail ?? 'Selected model cannot generate responses with this API key.'}
          </p>
          <div className="flex flex-wrap gap-2">
            {onApplyRecommended && (
              <Button
                type="button"
                variant="primary"
                onClick={onApplyRecommended}
                disabled={applyingRecommended || scanning}
              >
                {applyingRecommended ? 'Switching…' : `Use ${recommended}`}
              </Button>
            )}
            <Button type="button" variant="outline-sm" onClick={() => onModelChange(recommended)}>
              Select in dropdown
            </Button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="block space-y-2 flex-1 min-w-[200px]">
          <span className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">Model</span>
          <select
            value={model}
            onChange={(event) => onModelChange(event.target.value)}
            className="w-full rounded border border-hairline bg-canvas-soft/50 px-3 py-2 font-mono text-xs text-ink focus:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
          >
            {models.length === 0 && (
              <option value={model}>{model || 'Enter or scan models'}</option>
            )}
            {models.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.display_name}
                {entry.status === 'available' ? ' ✓' : entry.status === 'quota_exhausted' ? ' (no quota)' : ''}
              </option>
            ))}
          </select>
        </label>
        <Button type="button" variant="outline-sm" onClick={onScan} disabled={scanning}>
          {scanning ? 'Scanning quota…' : 'Scan models'}
        </Button>
      </div>

      {catalog?.key_format && (
        <p className="text-xs text-body-mid font-mono">
          Key format: <span className="text-ink">{catalog.key_format}</span>
          {recommended && recommended !== model && (
            <>
              {' '}
              · Suggested:{' '}
              <button
                type="button"
                className="text-accent-breeze hover:underline"
                onClick={() => onModelChange(recommended)}
              >
                {recommended}
              </button>
            </>
          )}
        </p>
      )}

      {currentStatus && (
        <div className="rounded-sm border border-hairline bg-canvas-soft p-3 space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-body-mid">Selected model</span>
            <span className={currentStatus.status === 'available' ? 'text-accent-breeze' : 'text-hostile'}>
              {statusLabel(currentStatus.status)}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-canvas-mid overflow-hidden">
            <div
              className={`h-full transition-all ${statusColor(currentStatus.status)}`}
              style={{ width: `${currentStatus.availability_pct ?? 0}%` }}
            />
          </div>
          {currentStatus.detail && (
            <p className="text-xs text-body-mid">{currentStatus.detail}</p>
          )}
        </div>
      )}

      {catalog?.scanned && models.length > 0 && (
        <div className="space-y-2">
          <p className="font-mono text-[11px] tracking-caption-mono-sm text-body-mid uppercase">
            Model availability
          </p>
          <div className="max-h-56 overflow-y-auto space-y-2 rounded-sm border border-hairline bg-canvas-soft/40 p-2">
            {models
              .filter((m) => m.status && m.status !== 'untested')
              .slice(0, 12)
              .map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onModelChange(entry.id)}
                  className={`w-full text-left rounded-sm px-2 py-2 hover:bg-canvas-soft transition-colors ${
                    entry.id === model ? 'ring-1 ring-accent-breeze/40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-ink truncate">{entry.id}</span>
                    <span className="text-[11px] font-mono text-body-mid shrink-0">
                      {entry.availability_pct ?? 0}%
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full rounded-full bg-canvas-mid overflow-hidden">
                    <div
                      className={`h-full ${statusColor(entry.status)}`}
                      style={{ width: `${entry.availability_pct ?? 0}%` }}
                    />
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}