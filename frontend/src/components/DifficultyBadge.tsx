'use client';

import { useState, useEffect } from 'react';

interface DifficultyFactor {
  name: string;
  score: number;
  explanation: string;
}

interface DifficultyResponse {
  overall: number;
  factors: DifficultyFactor[];
}

export default function DifficultyBadge({ scenarioId }: { scenarioId: string }) {
  const [data, setData] = useState<DifficultyResponse | null>(null);

  useEffect(() => {
    if (!scenarioId) return;
    fetch(`/api/scenarios/${scenarioId}/difficulty`)
      .then(res => res.json())
      .then(setData)
      .catch(console.error);
  }, [scenarioId]);

  if (!data) return null;

  const { overall, factors } = data;
  
  let colorClass = "text-kn-friendly border-kn-friendly bg-kn-friendly/10";
  let barColor = "bg-kn-friendly";
  if (overall >= 7) {
    colorClass = "text-kn-hostile border-kn-hostile bg-kn-hostile/10";
    barColor = "bg-kn-hostile";
  } else if (overall >= 4) {
    colorClass = "text-kn-warning border-kn-warning bg-kn-warning/10";
    barColor = "bg-kn-warning";
  }

  return (
    <div className="group relative inline-block">
      <div className={`flex items-center gap-2 border px-3 py-1 font-mono text-[11px] tracking-caption-mono-sm ${colorClass}`}>
        <span>COMPLEXITY: {overall}/10</span>
        <div className="flex h-1 w-8 overflow-hidden bg-canvas-soft/40">
          <div className={`h-full ${barColor}`} style={{ width: `${(overall / 10) * 100}%` }} />
        </div>
      </div>

      <div className="invisible absolute bottom-full left-1/2 mb-2 w-64 -translate-x-1/2 border border-hairline bg-canvas-card p-3 text-left opacity-0 transition-all group-hover:visible group-hover:opacity-100 z-50">
        <p className="mb-2 font-mono text-[11px] text-body-mid tracking-wider">DIFFICULTY FACTORS</p>
        <div className="space-y-2">
          {factors.map((f, i) => (
            <div key={i} className="text-xs">
              <div className="flex justify-between font-mono">
                <span className="text-body">{f.name}</span>
                <span className={f.score >= 3 ? "text-kn-hostile" : "text-kn-warning"}>+{f.score}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-body-mid">{f.explanation}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
