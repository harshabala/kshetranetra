interface Props {
  currentStep: number;
  totalSteps: number;
  onStepChange: (step: number) => void;
  isPlaying?: boolean;
  onTogglePlay?: () => void;
}

export default function TimelineScrubber({ currentStep, totalSteps, onStepChange, isPlaying, onTogglePlay }: Props) {
  const progress = totalSteps > 0 ? (currentStep / totalSteps) * 100 : 0;

  return (
    <div className="flex items-center gap-4 px-6 py-3 bg-black/30 border-t border-kn-card">
      <div className="flex gap-2 text-gray-600 font-mono text-sm">
        <button onClick={() => onStepChange(0)}>&#x23EE;</button>
        <button onClick={() => onStepChange(Math.max(0, currentStep - 1))}>&#x23EA;</button>
        <button onClick={onTogglePlay} className={isPlaying ? "text-kn-friendly" : ""}>
          {isPlaying ? "\u23F8" : "\u25B6"}
        </button>
        <button onClick={() => onStepChange(Math.min(totalSteps, currentStep + 1))}>&#x23E9;</button>
        <button onClick={() => onStepChange(totalSteps)}>&#x23ED;</button>
      </div>

      <div className="flex-1 relative h-1 bg-white/5 rounded cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const pct = (e.clientX - rect.left) / rect.width;
          onStepChange(Math.round(pct * totalSteps));
        }}
      >
        <div
          className="h-full bg-gradient-to-r from-kn-friendly to-kn-info rounded shadow-[0_0_8px_rgba(0,255,136,0.3)]"
          style={{ width: `${progress}%`, transition: "width 0.3s" }}
        />
      </div>

      <span className="text-gray-500 font-mono text-xs">
        DAY {currentStep} / {totalSteps}
      </span>
    </div>
  );
}
