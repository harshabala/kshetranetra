'use client';

export interface PageSkeletonProps {
  rows?: number;
  label?: string;
}

export function PageSkeleton({ rows = 3, label = 'Loading' }: PageSkeletonProps) {
  return (
    <div
      className="space-y-3"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label={label}
    >
      <div className="flex items-center gap-2 font-mono text-[10px] tracking-caption-mono-sm text-body-mid">
        <span className="loading-dot-pulse h-1.5 w-1.5 rounded-full bg-accent-breeze" />
        <span className="loading-dot-pulse-delay-1 h-1.5 w-1.5 rounded-full bg-accent-breeze" />
        <span className="loading-dot-pulse-delay-2 h-1.5 w-1.5 rounded-full bg-accent-breeze" />
        <span>{label}…</span>
      </div>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-sm border border-hairline bg-canvas-soft px-4 py-5"
        >
          <div className="mb-3 h-3 w-1/3 rounded bg-white/10" />
          <div className="mb-2 h-2 w-2/3 rounded bg-white/5" />
          <div className="h-2 w-1/2 rounded bg-white/5" />
        </div>
      ))}
    </div>
  );
}