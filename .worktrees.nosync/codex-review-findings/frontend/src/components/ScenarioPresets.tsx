"use client";

import type { ScenarioPreset } from "@/lib/scenarioPresets";
import { SCENARIO_PRESETS } from "@/lib/scenarioPresets";

interface ScenarioPresetsProps {
  onSelect: (preset: ScenarioPreset) => void;
  disabled?: boolean;
}

const TAG_COLORS: Record<string, string> = {
  asia: "border-kn-info/40 text-kn-info",
  europe: "border-kn-neutral/40 text-kn-neutral",
  "middle-east": "border-kn-warning/40 text-kn-warning",
  arctic: "border-cyan-400/40 text-cyan-400",
  naval: "border-kn-info/40 text-kn-info",
  border: "border-kn-warning/40 text-kn-warning",
  conventional: "border-kn-friendly/40 text-kn-friendly",
  "great-power": "border-kn-hostile/40 text-kn-hostile",
  "multi-front": "border-kn-hostile/40 text-kn-hostile",
  "nuclear-risk": "border-red-500/50 text-red-400",
  missile: "border-kn-warning/40 text-kn-warning",
  proxy: "border-kn-neutral/40 text-kn-neutral",
  territorial: "border-kn-warning/40 text-kn-warning",
  alliance: "border-kn-friendly/40 text-kn-friendly",
  resource: "border-kn-highlight/40 text-kn-highlight",
};

function getTagClasses(tag: string): string {
  return TAG_COLORS[tag] || "border-white/20 text-gray-400";
}

export default function ScenarioPresets({ onSelect, disabled }: ScenarioPresetsProps) {
  return (
    <div className="mt-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-kn-info/20 to-transparent" />
        <p className="font-mono text-[10px] tracking-[0.28em] text-kn-info/60">
          PRESET SCENARIOS
        </p>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-kn-info/20 to-transparent" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SCENARIO_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(preset)}
            className="group relative overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-4 text-left transition-all duration-300 hover:border-kn-info/40 hover:bg-white/[0.06] hover:shadow-[0_0_20px_rgba(72,175,255,0.08)] disabled:pointer-events-none disabled:opacity-40"
          >
            {/* Corner accents */}
            <div className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />
            <div className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r border-t border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />
            <div className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />
            <div className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />

            {/* Hover glow line at top */}
            <div className="pointer-events-none absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-kn-info/0 to-transparent transition-all duration-300 group-hover:via-kn-info/50" />

            <p className="font-['Orbitron'] text-[11px] font-bold tracking-[0.18em] text-white transition-colors group-hover:text-kn-info">
              {preset.title}
            </p>
            <p className="mt-1.5 text-[10px] font-mono tracking-[0.1em] text-gray-500">
              {preset.subtitle}
            </p>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {preset.tags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-full border px-2 py-0.5 text-[8px] font-mono uppercase tracking-[0.18em] ${getTagClasses(tag)}`}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Launch indicator on hover */}
            <div className="mt-3 flex items-center gap-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <div className="h-1 w-1 rounded-full bg-kn-friendly animate-pulse" />
              <span className="font-mono text-[8px] tracking-[0.24em] text-kn-friendly">
                QUICK LAUNCH
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
