'use client';

import type { ReactNode } from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="rounded-sm border border-hairline bg-canvas-soft p-8 text-center">
      {icon ? <div className="mb-4 flex justify-center text-body-mid">{icon}</div> : null}
      <p className="font-sans text-body-md text-body">{title}</p>
      {description ? (
        <p className="mt-2 font-mono text-[11px] leading-relaxed text-body-mid">{description}</p>
      ) : null}
      {actionLabel && actionHref ? (
        <Button href={actionHref} variant="primary" className="mt-4">
          {actionLabel}
        </Button>
      ) : null}
      {actionLabel && onAction && !actionHref ? (
        <Button type="button" variant="primary" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}