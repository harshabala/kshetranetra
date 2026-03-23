"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getAnalyticsOverview, type AnalyticsOverview } from "@/lib/api";

const EVENT_TYPE_COLORS: Record<string, string> = {
  military: "#ff0040",
  diplomatic: "#00ff41",
  economic: "#ffbf00",
  intelligence: "#00e5ff",
  humanitarian: "#a855f7",
  movement: "#ff0040",
  combat: "#ff0040",
  supply: "#ffbf00",
  cyber: "#00e5ff",
  escalation: "#ff6600",
};

const STATUS_COLORS: Record<string, string> = {
  completed: "#00ff41",
  running: "#ffbf00",
  failed: "#ff0040",
  draft: "#6b7280",
};

function fallbackColor(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = key.charCodeAt(i) + ((hash << 5) - hash);
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 70%, 55%)`;
}

/* ── Stat Card ──────────────────────────────────────────────────── */

function StatCard({ icon, label, value }: { icon: string; label: string; value: string | number }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-2 rounded-lg border px-6 py-5"
      style={{
        background: "rgba(0, 255, 65, 0.03)",
        borderColor: "rgba(0, 255, 65, 0.25)",
      }}
    >
      <span className="text-2xl">{icon}</span>
      <span className="font-mono text-3xl font-bold text-[#00ff41]">{value}</span>
      <span className="font-mono text-xs uppercase tracking-widest text-gray-500">{label}</span>
    </div>
  );
}

/* ── Horizontal Bar Chart ───────────────────────────────────────── */

function HorizontalBarChart({
  data,
  colorMap,
}: {
  data: Record<string, number>;
  colorMap: Record<string, string>;
}) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(...entries.map(([, v]) => v), 1);

  return (
    <div className="flex flex-col gap-2">
      {entries.map(([label, count]) => {
        const color = colorMap[label] || fallbackColor(label);
        const pct = (count / max) * 100;
        return (
          <div key={label} className="flex items-center gap-3 font-mono text-sm">
            <span className="w-28 shrink-0 text-right text-gray-400 capitalize">{label}</span>
            <div className="relative flex-1 h-5 rounded-sm overflow-hidden" style={{ background: "rgba(255,255,255,0.04)" }}>
              <div
                className="h-full rounded-sm transition-all duration-700"
                style={{ width: `${pct}%`, background: color, opacity: 0.85 }}
              />
            </div>
            <span className="w-12 text-right text-gray-300">{count}</span>
          </div>
        );
      })}
      {entries.length === 0 && (
        <span className="font-mono text-sm text-gray-600">No event data available</span>
      )}
    </div>
  );
}

/* ── Donut Chart (CSS conic-gradient) ───────────────────────────── */

function DonutChart({ data, colorMap }: { data: Record<string, number>; colorMap: Record<string, string> }) {
  const entries = Object.entries(data).filter(([, v]) => v > 0);
  const total = entries.reduce((sum, [, v]) => sum + v, 0);

  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-48">
        <span className="font-mono text-sm text-gray-600">No run data</span>
      </div>
    );
  }

  // Build conic-gradient stops
  let angle = 0;
  const stops: string[] = [];
  entries.forEach(([key, value]) => {
    const color = colorMap[key] || fallbackColor(key);
    const slice = (value / total) * 360;
    stops.push(`${color} ${angle}deg ${angle + slice}deg`);
    angle += slice;
  });

  const gradient = `conic-gradient(${stops.join(", ")})`;

  return (
    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 sm:gap-8">
      <div
        className="shrink-0 rounded-full"
        style={{
          width: 160,
          height: 160,
          background: gradient,
          mask: "radial-gradient(circle at center, transparent 52%, black 53%)",
          WebkitMask: "radial-gradient(circle at center, transparent 52%, black 53%)",
        }}
      />
      <div className="flex flex-col gap-2 w-full">
        {entries.map(([key, value]) => (
          <div key={key} className="flex items-center gap-2 font-mono text-sm w-full">
            <span
              className="inline-block shrink-0 w-3 h-3 rounded-sm"
              style={{ background: colorMap[key] || fallbackColor(key) }}
            />
            <span className="capitalize text-gray-400 truncate">{key}</span>
            <span className="text-gray-300 ml-auto pl-3 shrink-0">
              {value} ({total > 0 ? Math.round((value / total) * 100) : 0}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Country Ranking ────────────────────────────────────────────── */

function CountryRanking({ countries }: { countries: { country: string; count: number }[] }) {
  const max = Math.max(...countries.map((c) => c.count), 1);
  const top = countries.slice(0, 10);

  return (
    <div className="flex flex-col gap-2">
      {top.map((c, i) => {
        const pct = (c.count / max) * 100;
        return (
          <div key={c.country} className="flex items-center gap-3 font-mono text-sm">
            <span className="w-6 text-right text-gray-600">{i + 1}.</span>
            <span className="w-10 shrink-0 text-[#00e5ff] font-bold">{c.country}</span>
            <div className="relative flex-1 h-4 rounded-sm overflow-hidden" style={{ background: "rgba(255,255,255,0.04)" }}>
              <div
                className="h-full rounded-sm"
                style={{ width: `${pct}%`, background: "#00e5ff", opacity: 0.6 }}
              />
            </div>
            <span className="w-8 text-right text-gray-300">{c.count}</span>
          </div>
        );
      })}
      {top.length === 0 && (
        <span className="font-mono text-sm text-gray-600">No country data available</span>
      )}
    </div>
  );
}

/* ── Status Badge ───────────────────────────────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const color = STATUS_COLORS[status] || "#6b7280";
  return (
    <span
      className="inline-block rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider"
      style={{ background: `${color}20`, color, border: `1px solid ${color}40` }}
    >
      {status}
    </span>
  );
}

/* ── Main Page ──────────────────────────────────────────────────── */

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    getAnalyticsOverview()
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0a0a" }}>
        <p className="font-mono text-[#ff0040]">SYSTEM ERROR: {error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0a0a" }}>
        <p className="font-mono text-[#00ff41] animate-pulse tracking-widest">LOADING ANALYTICS...</p>
      </div>
    );
  }

  const completionRate = useMemo(
    () => (data.total_runs > 0 ? Math.round((data.completed_runs / data.total_runs) * 100) : 0),
    [data.total_runs, data.completed_runs],
  );

  return (
    <div className="min-h-screen px-6 py-10" style={{ background: "#0a0a0a", color: "#e5e7eb" }}>
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex items-center gap-4">
          <button
            onClick={() => router.push("/")}
            className="font-mono text-sm text-gray-500 hover:text-[#00ff41] transition-colors"
          >
            &larr; HOME
          </button>
          <div className="flex-1" />
          <h1
            className="font-mono text-xl uppercase tracking-[0.25em]"
            style={{ color: "#00ff41" }}
          >
            Analytics Dashboard
          </h1>
          <div className="flex-1" />
          <div className="w-20" /> {/* spacer */}
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          <StatCard icon={"\u{1F30D}"} label="Scenarios" value={data.total_scenarios} />
          <StatCard icon={"\u{1F680}"} label="Simulation Runs" value={data.total_runs} />
          <StatCard icon={"\u26A1"} label="Events Generated" value={data.total_events} />
          <StatCard icon={"\u2705"} label="Completion Rate" value={`${completionRate}%`} />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
          {/* Event Type Breakdown */}
          <div
            className="rounded-lg border p-6"
            style={{
              background: "rgba(255,255,255,0.02)",
              borderColor: "rgba(255,255,255,0.08)",
            }}
          >
            <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-4">
              Event Type Breakdown
            </h2>
            <HorizontalBarChart data={data.event_type_breakdown} colorMap={EVENT_TYPE_COLORS} />
          </div>

          {/* Runs by Status */}
          <div
            className="rounded-lg border p-6"
            style={{
              background: "rgba(255,255,255,0.02)",
              borderColor: "rgba(255,255,255,0.08)",
            }}
          >
            <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-4">
              Runs by Status
            </h2>
            <DonutChart data={data.runs_by_status} colorMap={STATUS_COLORS} />
          </div>
        </div>

        {/* Country Involvement */}
        <div
          className="rounded-lg border p-6 mb-10"
          style={{
            background: "rgba(255,255,255,0.02)",
            borderColor: "rgba(255,255,255,0.08)",
          }}
        >
          <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-4">
            Top Countries by Involvement
          </h2>
          <CountryRanking countries={data.country_involvement} />
        </div>

        {/* Recent Scenarios Table */}
        <div
          className="rounded-lg border p-6"
          style={{
            background: "rgba(255,255,255,0.02)",
            borderColor: "rgba(255,255,255,0.08)",
          }}
        >
          <h2 className="font-mono text-sm uppercase tracking-widest text-gray-500 mb-4">
            Recent Scenarios
          </h2>
          {data.recent_scenarios.length === 0 ? (
            <p className="font-mono text-sm text-gray-600">No scenarios yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full font-mono text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-left text-gray-500 text-xs uppercase tracking-wider">
                    <th className="pb-2 pr-4">Prompt</th>
                    <th className="pb-2 pr-4 w-28">Status</th>
                    <th className="pb-2 w-40">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_scenarios.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => router.push(`/scenario/${s.id}`)}
                      className="border-b border-white/5 cursor-pointer hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3 pr-4 text-gray-300 truncate max-w-md">
                        {s.prompt_text.length > 80 ? s.prompt_text.slice(0, 80) + "..." : s.prompt_text}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="py-3 text-gray-500 text-xs">
                        {s.created_at ? new Date(s.created_at).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-8 text-center font-mono text-xs text-gray-700 tracking-wider">
          KSHETRANETRA ANALYTICS // AVG EVENTS/RUN: {data.avg_events_per_run}
        </div>
      </div>
    </div>
  );
}
