"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { compareForces, getInventoryOverview } from "@/lib/api";
import type {
  CountryInventoryOverview,
  ForceComparisonCountry,
  ForceComparisonResponse,
} from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const COUNTRY_COLORS = ["#00ff41", "#00e5ff", "#ffbf00", "#ff0040"];

const COMPARE_CATEGORIES = [
  "tanks",
  "aircraft",
  "ships",
  "submarines",
  "helicopters",
  "missiles",
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  tanks: "ARMORED / LAND",
  aircraft: "COMBAT AIRCRAFT",
  ships: "NAVAL VESSELS",
  submarines: "SUBMARINES",
  helicopters: "HELICOPTERS",
  missiles: "MISSILE SYSTEMS",
};

const CATEGORY_ICONS: Record<string, string> = {
  tanks: "\u{1F6E1}\uFE0F",
  aircraft: "\u2708\uFE0F",
  ships: "\u{1F6A2}",
  submarines: "\u{1F30A}",
  helicopters: "\u{1F681}",
  missiles: "\u{1F680}",
};

// Radar chart axes
const RADAR_AXES = [
  { key: "tanks", label: "Land Power" },
  { key: "aircraft", label: "Air Power" },
  { key: "ships", label: "Naval Power" },
  { key: "missiles", label: "Missile Sys" },
  { key: "helicopters", label: "Air Defense" },
  { key: "personnel", label: "Personnel" },
];

const PRESETS = [
  { label: "IND vs CHN vs PAK", codes: ["IND", "CHN", "PAK"] },
  { label: "USA vs RUS vs CHN", codes: ["USA", "RUS", "CHN"] },
  { label: "NATO Big 3", codes: ["USA", "GBR", "FRA"] },
  { label: "South Asia", codes: ["IND", "PAK"] },
  { label: "Superpowers", codes: ["USA", "RUS", "CHN", "IND"] },
];

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatBudget(n: number | null): string {
  if (!n) return "N/A";
  if (n >= 1e12) return `$${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(0)}M`;
  return `$${n.toLocaleString()}`;
}

function formatNumber(n: number): string {
  return n.toLocaleString();
}

/* ------------------------------------------------------------------ */
/*  Radar Chart (pure SVG)                                             */
/* ------------------------------------------------------------------ */

function RadarChart({
  countries,
}: {
  countries: ForceComparisonCountry[];
}) {
  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - 50;
  const levels = 4;
  const axisCount = RADAR_AXES.length;
  const angleStep = (2 * Math.PI) / axisCount;

  // Get max values across all countries for normalization
  const maxValues: Record<string, number> = {};
  for (const axis of RADAR_AXES) {
    let max = 0;
    for (const c of countries) {
      const val =
        axis.key === "personnel"
          ? c.personnel
          : c.equipment_totals[axis.key] || 0;
      if (val > max) max = val;
    }
    maxValues[axis.key] = max || 1;
  }

  // Compute point for a given axis index and value (0-1 normalized)
  const getPoint = (axisIdx: number, normalizedVal: number) => {
    const angle = axisIdx * angleStep - Math.PI / 2;
    const r = normalizedVal * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full max-w-[360px] mx-auto"
    >
      {/* Background grid circles */}
      {Array.from({ length: levels }, (_, i) => {
        const r = ((i + 1) / levels) * maxR;
        const points = Array.from({ length: axisCount }, (_, j) => {
          const angle = j * angleStep - Math.PI / 2;
          return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
        }).join(" ");
        return (
          <polygon
            key={i}
            points={points}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={1}
          />
        );
      })}

      {/* Axis lines */}
      {RADAR_AXES.map((_, i) => {
        const p = getPoint(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={1}
          />
        );
      })}

      {/* Country polygons */}
      {countries.map((country, ci) => {
        const color = COUNTRY_COLORS[ci % COUNTRY_COLORS.length];
        const points = RADAR_AXES.map((axis, ai) => {
          const val =
            axis.key === "personnel"
              ? country.personnel
              : country.equipment_totals[axis.key] || 0;
          const normalized = val / maxValues[axis.key];
          const p = getPoint(ai, normalized);
          return `${p.x},${p.y}`;
        }).join(" ");

        return (
          <g key={country.iso}>
            <polygon
              points={points}
              fill={color}
              fillOpacity={0.12}
              stroke={color}
              strokeWidth={2}
              strokeOpacity={0.8}
            />
            {/* Data points */}
            {RADAR_AXES.map((axis, ai) => {
              const val =
                axis.key === "personnel"
                  ? country.personnel
                  : country.equipment_totals[axis.key] || 0;
              const normalized = val / maxValues[axis.key];
              const p = getPoint(ai, normalized);
              return (
                <circle
                  key={ai}
                  cx={p.x}
                  cy={p.y}
                  r={3}
                  fill={color}
                  stroke="#0a0a0a"
                  strokeWidth={1.5}
                />
              );
            })}
          </g>
        );
      })}

      {/* Axis labels */}
      {RADAR_AXES.map((axis, i) => {
        const p = getPoint(i, 1.22);
        return (
          <text
            key={i}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-gray-500"
            style={{ fontSize: "9px", fontFamily: "monospace" }}
          >
            {axis.label.toUpperCase()}
          </text>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Comparison Bar                                                     */
/* ------------------------------------------------------------------ */

function ComparisonBar({
  category,
  countries,
}: {
  category: string;
  countries: ForceComparisonCountry[];
}) {
  const maxVal = Math.max(
    ...countries.map((c) => c.equipment_totals[category] || 0),
    1
  );

  return (
    <div className="rounded-lg border border-white/10 bg-[#111] p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-lg">{CATEGORY_ICONS[category]}</span>
        <span className="font-mono text-xs font-bold tracking-wider text-gray-400">
          {CATEGORY_LABELS[category]}
        </span>
      </div>
      <div className="space-y-2">
        {countries.map((c, ci) => {
          const count = c.equipment_totals[category] || 0;
          const pct = (count / maxVal) * 100;
          const color = COUNTRY_COLORS[ci % COUNTRY_COLORS.length];
          const isMax = count === maxVal && count > 0;

          return (
            <div key={c.iso} className="flex items-center gap-3">
              <span className="font-mono text-[10px] text-gray-500 w-8 shrink-0">
                {c.iso}
              </span>
              <div className="flex-1 relative h-6 bg-white/5 rounded overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 rounded transition-all duration-700"
                  style={{
                    width: `${Math.max(pct, 1)}%`,
                    background: `linear-gradient(90deg, ${color}33, ${color}66)`,
                    borderRight: `2px solid ${color}`,
                    boxShadow: isMax ? `0 0 12px ${color}44` : "none",
                  }}
                />
                <span
                  className="absolute inset-y-0 flex items-center font-mono text-xs font-bold px-2"
                  style={{
                    left: pct > 30 ? "auto" : `${Math.max(pct, 2)}%`,
                    right: pct > 30 ? `${100 - pct + 2}%` : "auto",
                    color: pct > 30 ? color : "#999",
                  }}
                >
                  {formatNumber(count)}
                </span>
              </div>
              {isMax && (
                <span
                  className="font-mono text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded"
                  style={{
                    color,
                    background: `${color}15`,
                    border: `1px solid ${color}30`,
                  }}
                >
                  LEAD
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Equipment Detail Accordion                                         */
/* ------------------------------------------------------------------ */

function EquipmentAccordion({
  category,
  countries,
}: {
  category: string;
  countries: ForceComparisonCountry[];
}) {
  const [open, setOpen] = useState(false);

  // Gather all unique items across countries
  const allItems = useMemo(() => {
    const nameSet = new Set<string>();
    for (const c of countries) {
      for (const item of c.by_category[category] || []) {
        nameSet.add(item.name);
      }
    }
    const names = Array.from(nameSet);

    // Build lookup for each country
    return names.map((name) => ({
      name,
      counts: countries.map((c) => {
        const found = (c.by_category[category] || []).find(
          (i) => i.name === name
        );
        return found?.count || 0;
      }),
    }));
  }, [category, countries]);

  if (allItems.length === 0) return null;

  return (
    <div className="border border-white/10 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-4 py-3 bg-[#111] hover:bg-[#151515] transition-colors"
      >
        <span
          className="text-gray-500 text-xs transition-transform"
          style={{ transform: open ? "rotate(90deg)" : "rotate(0deg)" }}
        >
          &#9654;
        </span>
        <span className="text-lg">{CATEGORY_ICONS[category]}</span>
        <span className="font-mono text-xs font-bold tracking-wider text-gray-300">
          {CATEGORY_LABELS[category]}
        </span>
        <span className="ml-auto font-mono text-[10px] text-gray-600">
          {allItems.length} ITEMS
        </span>
      </button>

      {open && (
        <div className="bg-[#0a0a0a] border-t border-white/10">
          {/* Header row */}
          <div className="flex items-center px-4 py-2 border-b border-white/5">
            <span className="flex-1 font-mono text-[9px] text-gray-600 uppercase tracking-wider">
              Equipment
            </span>
            {countries.map((c, ci) => (
              <span
                key={c.iso}
                className="w-20 text-right font-mono text-[9px] uppercase tracking-wider"
                style={{ color: COUNTRY_COLORS[ci % COUNTRY_COLORS.length] }}
              >
                {c.iso}
              </span>
            ))}
          </div>
          {/* Items */}
          {allItems.map((item) => (
            <div
              key={item.name}
              className="flex items-center px-4 py-1.5 border-b border-white/5 hover:bg-white/[0.02]"
            >
              <span className="flex-1 font-mono text-[11px] text-gray-400 truncate pr-2">
                {item.name.replace(/\s*\([^)]*\)\s*$/, "")}
              </span>
              {item.counts.map((count, ci) => (
                <span
                  key={ci}
                  className="w-20 text-right font-mono text-xs font-bold"
                  style={{
                    color:
                      count > 0
                        ? COUNTRY_COLORS[ci % COUNTRY_COLORS.length]
                        : "#333",
                  }}
                >
                  {count > 0 ? formatNumber(count) : "-"}
                </span>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function OrbatPage() {
  const router = useRouter();
  const [overview, setOverview] = useState<CountryInventoryOverview[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [comparison, setComparison] = useState<ForceComparisonResponse | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Load available countries
  useEffect(() => {
    getInventoryOverview()
      .then(setOverview)
      .catch(() => {})
      .finally(() => setOverviewLoading(false));
  }, []);

  // Fetch comparison when selection changes (2+ countries)
  const fetchComparison = useCallback(async (codes: string[]) => {
    if (codes.length < 2) {
      setComparison(null);
      return;
    }
    setLoading(true);
    try {
      const data = await compareForces(codes);
      setComparison(data);
    } catch {
      setComparison(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleCountry = useCallback(
    (iso: string) => {
      setSelected((prev) => {
        let next: string[];
        if (prev.includes(iso)) {
          next = prev.filter((c) => c !== iso);
        } else if (prev.length >= 4) {
          return prev; // max 4
        } else {
          next = [...prev, iso];
        }
        fetchComparison(next);
        return next;
      });
    },
    [fetchComparison]
  );

  const applyPreset = useCallback(
    (codes: string[]) => {
      setSelected(codes);
      fetchComparison(codes);
      setDropdownOpen(false);
    },
    [fetchComparison]
  );

  const countries = comparison?.countries || [];

  // Find winner for a given metric
  const getWinner = (
    getter: (c: ForceComparisonCountry) => number
  ): string | null => {
    if (countries.length === 0) return null;
    let maxVal = -1;
    let winner = "";
    for (const c of countries) {
      const val = getter(c);
      if (val > maxVal) {
        maxVal = val;
        winner = c.iso;
      }
    }
    return maxVal > 0 ? winner : null;
  };

  const personnelWinner = getWinner((c) => c.personnel);
  const budgetWinner = getWinner((c) => c.defense_budget);
  const equipWinner = getWinner((c) =>
    Object.values(c.equipment_totals).reduce((a, b) => a + b, 0)
  );

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-gray-100">
      {/* Header */}
      <header className="border-b border-white/10 bg-[#0a0a0a]/95 backdrop-blur sticky top-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/")}
              className="text-gray-600 hover:text-gray-300 font-mono text-xs tracking-wider transition-colors"
            >
              &larr; HOME
            </button>
            <span className="text-white/20">|</span>
            <h1 className="font-mono text-sm font-bold tracking-[0.25em] text-[#00ff41]">
              ORDER OF BATTLE
            </h1>
            <span className="font-mono text-[10px] tracking-wider text-gray-600">
              // FORCE COMPARISON
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#ffbf00] animate-pulse" />
            <span className="font-mono text-[10px] text-gray-600 tracking-wider">
              ORBAT ANALYSIS
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* ── Country Selector ─────────────────────────────────── */}
        <div className="mb-6 rounded-lg border border-white/10 bg-[#111] p-5">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="font-mono text-xs text-gray-500 tracking-wider">
              SELECT NATIONS (2-4):
            </span>

            {/* Selected chips */}
            {selected.map((iso, ci) => {
              const country = overview.find((c) => c.iso_code === iso);
              return (
                <button
                  key={iso}
                  onClick={() => toggleCountry(iso)}
                  className="flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-xs font-bold tracking-wider transition-all"
                  style={{
                    color: COUNTRY_COLORS[ci % COUNTRY_COLORS.length],
                    background: `${COUNTRY_COLORS[ci % COUNTRY_COLORS.length]}15`,
                    border: `1px solid ${COUNTRY_COLORS[ci % COUNTRY_COLORS.length]}40`,
                  }}
                >
                  <span>{country?.flag}</span>
                  {country?.name.toUpperCase() || iso}
                  <span className="ml-1 opacity-60">&times;</span>
                </button>
              );
            })}

            {/* Add country dropdown */}
            {selected.length < 4 && (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-1 rounded border border-dashed border-white/20 px-3 py-1.5 font-mono text-xs text-gray-500 hover:border-[#00ff41]/40 hover:text-[#00ff41] transition-colors"
                >
                  + ADD NATION
                </button>
                {dropdownOpen && (
                  <div className="absolute top-full left-0 mt-1 w-56 max-h-60 overflow-y-auto rounded-lg border border-white/10 bg-[#0a0a0a] shadow-xl z-50">
                    {overviewLoading ? (
                      <div className="p-3 font-mono text-[10px] text-gray-600">
                        LOADING...
                      </div>
                    ) : (
                      overview
                        .filter((c) => !selected.includes(c.iso_code))
                        .map((c) => (
                          <button
                            key={c.iso_code}
                            onClick={() => {
                              toggleCountry(c.iso_code);
                              setDropdownOpen(false);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 font-mono text-xs text-gray-400 hover:bg-white/5 hover:text-gray-100 transition-colors"
                          >
                            <span>{c.flag}</span>
                            {c.name.toUpperCase()}
                            <span className="ml-auto text-[10px] text-gray-600">
                              {c.iso_code}
                            </span>
                          </button>
                        ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] text-gray-600 tracking-wider mr-1">
              PRESETS:
            </span>
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => applyPreset(preset.codes)}
                className="rounded border border-white/10 px-2.5 py-1 font-mono text-[10px] text-gray-500 hover:border-[#00e5ff]/30 hover:text-[#00e5ff] transition-colors tracking-wider"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Loading State ────────────────────────────────────── */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="font-mono text-sm text-[#00ff41] animate-pulse tracking-wider">
              ANALYZING FORCE COMPOSITION...
            </div>
          </div>
        )}

        {/* ── Placeholder when no selection ────────────────────── */}
        {!loading && selected.length < 2 && (
          <div className="py-20 text-center">
            <div className="font-mono text-sm text-gray-600 tracking-wider mb-2">
              SELECT AT LEAST 2 NATIONS TO COMPARE
            </div>
            <div className="font-mono text-[10px] text-gray-700 tracking-wider">
              Use presets above for quick comparisons
            </div>
          </div>
        )}

        {/* ── Comparison Dashboard ─────────────────────────────── */}
        {!loading && comparison && countries.length >= 2 && (
          <div className="space-y-6">
            {/* Top Stats Bar */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Personnel */}
              <div className="rounded-lg border border-white/10 bg-[#111] p-4">
                <div className="font-mono text-[9px] text-gray-600 uppercase tracking-wider mb-3">
                  Active Personnel
                </div>
                <div className="space-y-2">
                  {countries.map((c, ci) => {
                    const color =
                      COUNTRY_COLORS[ci % COUNTRY_COLORS.length];
                    const isWinner = c.iso === personnelWinner;
                    return (
                      <div
                        key={c.iso}
                        className="flex items-center justify-between"
                      >
                        <span className="font-mono text-xs text-gray-400 flex items-center gap-2">
                          <span>{c.flag}</span>
                          {c.iso}
                        </span>
                        <span
                          className="font-mono text-lg font-bold"
                          style={{
                            color,
                            textShadow: isWinner
                              ? `0 0 10px ${color}66`
                              : "none",
                          }}
                        >
                          {formatNumber(c.personnel)}
                          {isWinner && (
                            <span className="ml-2 text-[9px] opacity-60">
                              &#9733;
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Defense Budget */}
              <div className="rounded-lg border border-white/10 bg-[#111] p-4">
                <div className="font-mono text-[9px] text-gray-600 uppercase tracking-wider mb-3">
                  Defense Budget
                </div>
                <div className="space-y-2">
                  {countries.map((c, ci) => {
                    const color =
                      COUNTRY_COLORS[ci % COUNTRY_COLORS.length];
                    const isWinner = c.iso === budgetWinner;
                    return (
                      <div
                        key={c.iso}
                        className="flex items-center justify-between"
                      >
                        <span className="font-mono text-xs text-gray-400 flex items-center gap-2">
                          <span>{c.flag}</span>
                          {c.iso}
                        </span>
                        <span
                          className="font-mono text-lg font-bold"
                          style={{
                            color,
                            textShadow: isWinner
                              ? `0 0 10px ${color}66`
                              : "none",
                          }}
                        >
                          {formatBudget(c.defense_budget)}
                          {isWinner && (
                            <span className="ml-2 text-[9px] opacity-60">
                              &#9733;
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Total Equipment */}
              <div className="rounded-lg border border-white/10 bg-[#111] p-4">
                <div className="font-mono text-[9px] text-gray-600 uppercase tracking-wider mb-3">
                  Total Equipment
                </div>
                <div className="space-y-2">
                  {countries.map((c, ci) => {
                    const color =
                      COUNTRY_COLORS[ci % COUNTRY_COLORS.length];
                    const total = Object.values(c.equipment_totals).reduce(
                      (a, b) => a + b,
                      0
                    );
                    const isWinner = c.iso === equipWinner;
                    return (
                      <div
                        key={c.iso}
                        className="flex items-center justify-between"
                      >
                        <span className="font-mono text-xs text-gray-400 flex items-center gap-2">
                          <span>{c.flag}</span>
                          {c.iso}
                        </span>
                        <span
                          className="font-mono text-lg font-bold"
                          style={{
                            color,
                            textShadow: isWinner
                              ? `0 0 10px ${color}66`
                              : "none",
                          }}
                        >
                          {formatNumber(total)}
                          {isWinner && (
                            <span className="ml-2 text-[9px] opacity-60">
                              &#9733;
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 px-1">
              {countries.map((c, ci) => (
                <div key={c.iso} className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{
                      background:
                        COUNTRY_COLORS[ci % COUNTRY_COLORS.length],
                    }}
                  />
                  <span className="font-mono text-xs text-gray-400">
                    {c.flag} {c.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Radar Chart + Advantages Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Radar Chart */}
              <div className="rounded-lg border border-white/10 bg-[#111] p-5">
                <div className="font-mono text-xs font-bold tracking-wider text-gray-400 mb-4">
                  CAPABILITY MATRIX
                </div>
                <RadarChart countries={countries} />
              </div>

              {/* Advantages Panel */}
              <div className="rounded-lg border border-white/10 bg-[#111] p-5">
                <div className="font-mono text-xs font-bold tracking-wider text-gray-400 mb-4">
                  STRATEGIC ADVANTAGES
                </div>
                <div className="space-y-4 max-h-[340px] overflow-y-auto">
                  {Object.entries(comparison.advantages).map(([key, advList]) => {
                    const [isoA, , isoB] = key.split("_");
                    const countryA = countries.find((c) => c.iso === isoA);
                    const countryB = countries.find((c) => c.iso === isoB);
                    if (!countryA || !countryB || advList.length === 0)
                      return null;

                    return (
                      <div key={key}>
                        <div className="font-mono text-[10px] text-gray-500 tracking-wider mb-1.5">
                          {countryA.flag} {countryA.name} vs {countryB.flag}{" "}
                          {countryB.name}
                        </div>
                        <ul className="space-y-1">
                          {advList.map((adv, i) => (
                            <li
                              key={i}
                              className="font-mono text-[11px] text-gray-400 pl-3 relative before:content-[''] before:absolute before:left-0 before:top-[7px] before:w-1.5 before:h-1.5 before:rounded-full before:bg-[#00ff41]/50"
                            >
                              {adv}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Category Comparison Bars */}
            <div>
              <div className="font-mono text-xs font-bold tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                <span className="w-4 h-px bg-[#00ff41]/40" />
                CATEGORY BREAKDOWN
                <span className="flex-1 h-px bg-white/5" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {COMPARE_CATEGORIES.map((cat) => (
                  <ComparisonBar
                    key={cat}
                    category={cat}
                    countries={countries}
                  />
                ))}
              </div>
            </div>

            {/* Equipment Detail Accordion */}
            <div>
              <div className="font-mono text-xs font-bold tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                <span className="w-4 h-px bg-[#ffbf00]/40" />
                EQUIPMENT DETAIL
                <span className="flex-1 h-px bg-white/5" />
              </div>
              <div className="space-y-2">
                {COMPARE_CATEGORIES.map((cat) => (
                  <EquipmentAccordion
                    key={cat}
                    category={cat}
                    countries={countries}
                  />
                ))}
              </div>
            </div>

            {/* Classification footer */}
            <div className="border-t border-white/5 pt-4 mt-8">
              <div className="font-mono text-[9px] text-gray-700 tracking-wider text-center">
                CLASSIFICATION: UNCLASSIFIED // FOR SIMULATION PURPOSES ONLY //
                DATA SOURCES: IISS MILITARY BALANCE, SIPRI
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
