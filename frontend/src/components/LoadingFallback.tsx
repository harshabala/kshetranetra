"use client";

interface LoadingFallbackProps {
  label?: string;
}

export default function LoadingFallback({ label }: LoadingFallbackProps) {
  return (
    <div className="flex h-full min-h-[200px] w-full items-center justify-center bg-canvas-soft/40">
      <div className="flex flex-col items-center gap-4">
        {/* Scanning line effect */}
        <div className="relative h-1 w-48 overflow-hidden rounded-full bg-white/5">
          <div className="loading-scan-line absolute inset-y-0 left-0 w-1/3 rounded-full bg-accent-breeze/80" />
        </div>

        {/* Pulsing dots */}
        <div className="flex items-center gap-2">
          <span className="loading-dot-pulse h-1.5 w-1.5 rounded-full bg-accent-breeze" />
          <span className="loading-dot-pulse-delay-1 h-1.5 w-1.5 rounded-full bg-accent-breeze" />
          <span className="loading-dot-pulse-delay-2 h-1.5 w-1.5 rounded-full bg-accent-breeze" />
        </div>

        {/* Label */}
        <p className="font-mono text-[11px] tracking-caption-mono-sm text-accent-breeze/70">
          {label ? `LOADING ${label}...` : "LOADING..."}
        </p>
      </div>
    </div>
  );
}
