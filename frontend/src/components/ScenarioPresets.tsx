"use client";

import type { ScenarioPreset } from "@/lib/scenarioPresets";
import { SCENARIO_PRESETS } from "@/lib/scenarioPresets";

interface ScenarioPresetsProps {
  presets?: ScenarioPreset[];
  onSelect: (preset: ScenarioPreset) => void;
  selectedId?: string | null;
  disabled?: boolean;
}

const TAG_COLORS: Record<string, string> = {
  asia: "border-kn-info/40 text-kn-info",
  europe: "border-kn-neutral/40 text-kn-neutral",
  "middle-east": "border-kn-warning/40 text-kn-warning",
  arctic: "border-accent-breeze/40 text-accent-breeze",
  naval: "border-kn-info/40 text-kn-info",
  border: "border-kn-warning/40 text-kn-warning",
  conventional: "border-kn-friendly/40 text-kn-friendly",
  "great-power": "border-kn-hostile/40 text-kn-hostile",
  "multi-front": "border-kn-hostile/40 text-kn-hostile",
  "nuclear-risk": "border-hostile/50 text-hostile",
  missile: "border-kn-warning/40 text-kn-warning",
  proxy: "border-kn-neutral/40 text-kn-neutral",
  territorial: "border-kn-warning/40 text-kn-warning",
  alliance: "border-kn-friendly/40 text-kn-friendly",
  resource: "border-kn-highlight/40 text-kn-highlight",
};

function getTagClasses(tag: string): string {
  return TAG_COLORS[tag] || "border-white/20 text-body";
}

export default function ScenarioPresets({
  presets = SCENARIO_PRESETS,
  onSelect,
  selectedId,
  disabled,
}: ScenarioPresetsProps) {
  return (
    <div className="mt-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-kn-info/20 to-transparent" />
        <p className="font-mono text-[11px] tracking-caption-mono-sm text-kn-info/60">
          PRESET SCENARIOS
        </p>
        <div className="h-px flex-1 bg-gradient-to-r from-transparent via-kn-info/20 to-transparent" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {presets.map((preset) => {
          const isSelected = selectedId === preset.id;
          return (
          <button
            key={preset.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(preset)}
            aria-pressed={isSelected}
            className={`group relative overflow-hidden rounded-sm border px-4 py-4 text-left transition-all duration-300 disabled:pointer-events-none disabled:opacity-40 ${
              isSelected
                ? 'border-accent-breeze/60 bg-accent-breeze/10 ring-1 ring-accent-breeze/40'
                : 'border-hairline bg-white/[0.03] hover:border-kn-info/40 hover:bg-white/[0.06]'
            }`}
          >
            {/* Corner accents */}
            <div className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />
            <div className="pointer-events-none absolute right-0 top-0 h-3 w-3 border-r border-t border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />
            <div className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b border-l border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />
            <div className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-kn-info/0 transition-all duration-300 group-hover:border-kn-info/50" />

            {/* Hover glow line at top */}
            <div className="pointer-events-none absolute left-0 right-0 top-0 h-px bg-gradient-to-r from-transparent via-kn-info/0 to-transparent transition-all duration-300 group-hover:via-kn-info/50" />

            <p className="font-['Orbitron'] text-[11px] font-normal tracking-caption-mono-sm text-ink transition-colors group-hover:text-kn-info">
              {preset.title}
            </p>
            <p className="mt-1.5 text-[11px] font-mono tracking-caption-mono-sm text-body-mid">
              {preset.subtitle}
            </p>
            {preset.hook ? (
              <p className="mt-2 text-[11px] leading-snug text-body-mid hud-text-readable">
                {preset.hook}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {preset.tags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-mono uppercase tracking-caption-mono-sm ${getTagClasses(tag)}`}
                >
                  {tag}
                </span>
              ))}
            </div>

            <div
              className={`mt-3 flex items-center gap-1.5 transition-opacity duration-300 ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              }`}
            >
              <div className={`h-1 w-1 rounded-full animate-pulse ${isSelected ? 'bg-accent-breeze' : 'bg-kn-friendly'}`} />
              <span
                className={`font-mono text-[11px] tracking-caption-mono-sm ${
                  isSelected ? 'text-accent-breeze' : 'text-kn-friendly'
                }`}
              >
                {isSelected ? 'SELECTED' : 'QUICK LAUNCH'}
              </span>
            </div>
          </button>
        );
        })}
      </div>
    </div>
  );
}
