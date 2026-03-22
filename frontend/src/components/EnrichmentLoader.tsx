interface EnrichmentStep {
  step: string;
  detail: string;
}

export default function EnrichmentLoader({ steps }: { steps: EnrichmentStep[] }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-kn-bg p-8">
      <p className="font-mono text-[10px] tracking-[3px] text-gray-500 mb-6">INITIALIZING SCENARIO</p>
      <div className="w-full max-w-xl space-y-3">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-3">
            <span className="text-kn-friendly font-mono text-xs">&#x2713;</span>
            <span className="text-gray-300 font-mono text-sm">{s.detail}</span>
          </div>
        ))}
        <div className="flex items-center gap-3 animate-pulse">
          <span className="text-kn-highlight font-mono text-xs">&#x25D0;</span>
          <span className="text-kn-highlight font-mono text-sm">Processing...</span>
        </div>
      </div>
      <div className="w-full max-w-xl mt-6 h-0.5 bg-white/5 rounded overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-kn-friendly to-kn-info rounded"
          style={{ width: `${Math.min(steps.length * 20, 90)}%`, transition: "width 0.5s" }}
        />
      </div>
    </div>
  );
}
