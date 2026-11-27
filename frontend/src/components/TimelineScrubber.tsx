interface Props {
  currentStep: number;
  totalSteps: number;
  onStepChange: (step: number) => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
  speedLabel?: string;
  onCycleSpeed?: () => void;
}

export default function TimelineScrubber({
  currentStep,
  totalSteps,
  onStepChange,
  isPlaying,
  onTogglePlay,
  speedLabel,
  onCycleSpeed,
}: Props) {
  const maxIndex = Math.max(totalSteps - 1, 0);
  const progress = maxIndex > 0 ? (currentStep / maxIndex) * 100 : 0;

  return (
    <div className="hud-panel flex items-center gap-4 rounded-none border-x-0 border-b-0 border-t border-hairline bg-canvas-soft/30 px-6 py-3">
      <div className="flex gap-2 text-body-mid font-mono text-sm">
        <button onClick={() => onStepChange(0)}>&#x23EE;</button>
        <button onClick={() => onStepChange(Math.max(0, currentStep - 1))}>&#x23EA;</button>
        <button onClick={onTogglePlay} className={isPlaying ? "text-kn-friendly" : ""}>
          {isPlaying ? "\u23F8" : "\u25B6"}
        </button>
        <button onClick={() => onStepChange(Math.min(maxIndex, currentStep + 1))}>&#x23E9;</button>
        <button onClick={() => onStepChange(maxIndex)}>&#x23ED;</button>
      </div>

      {speedLabel && onCycleSpeed ? (
        <button
          type="button"
          onClick={onCycleSpeed}
          className="rounded-pill border border-kn-info/20 bg-kn-info/10 px-3 py-1 font-mono text-[11px] tracking-caption-mono-sm text-kn-info"
        >
          {speedLabel}
        </button>
      ) : null}

      <div
        role="slider"
        tabIndex={0}
        aria-label="Timeline step"
        aria-valuemin={0}
        aria-valuemax={maxIndex}
        aria-valuenow={currentStep}
        className="flex-1 relative h-1 bg-white/5 rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          onStepChange(Math.round(pct * maxIndex));
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onStepChange(Math.max(0, currentStep - 1));
          } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onStepChange(Math.min(maxIndex, currentStep + 1));
          }
        }}
      >
        <div
          className="h-full bg-gradient-to-r from-kn-friendly to-kn-info rounded"
          style={{ width: `${progress}%`, transition: "width 0.3s" }}
        />
      </div>

      <span className="text-body-mid font-mono text-xs">
        STEP {Math.min(currentStep + 1, totalSteps)} / {totalSteps}
      </span>
    </div>
  );
}
