"use client";

import { HUD } from '@/lib/design-tokens';

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getInventoryOverview,
  getCountryInventory,
} from "@/lib/api";
import type {
  CountryInventoryOverview,
  CountryInventoryDetail,
  EquipmentItem,
} from "@/lib/types";
import { useApiData } from "@/hooks/useApiData";
import EquipmentViewer from "@/components/EquipmentViewer";
import EquipmentDetailModal from "@/components/EquipmentDetailModal";
import { mapCategoryToType } from "@/lib/equipmentUtils";
import PageWrapper from "@/components/PageWrapper";
import Link from "next/link";

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STATUS_COLORS: Record<string, string> = {
  Active: HUD.green,
  Reserve: HUD.amber,
  Ordered: HUD.cyan,
};

type Branch = "army" | "navy" | "air_force";
type SortKey = "quantity" | "name" | "year";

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
/*  Equipment Card                                                     */
/* ------------------------------------------------------------------ */

function EquipmentCard({
  item,
  onSelect,
}: {
  item: EquipmentItem;
  onSelect: (item: EquipmentItem) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const statusColor = STATUS_COLORS[item.status] || "#7d8187";
  const eqType = mapCategoryToType(item.category);

  const specEntries = useMemo(() => {
    if (!item.specs) return [];
    return Object.entries(item.specs).map(([k, v]) => ({
      label: k
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()),
      value: typeof v === "boolean" ? (v ? "Yes" : "No") : String(v),
    }));
  }, [item.specs]);

  return (
    <div
      className="group relative flex flex-col rounded-sm border border-hairline bg-canvas-card transition-all hover:border-hairline"
    >
      {/* 3D Viewer / Silhouette */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Inspect ${item.item_name}`}
        className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
        onClick={() => onSelect(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(item);
          }
        }}
        title="Click to view details"
      >
        <EquipmentViewer
          equipmentType={eqType}
          name={item.item_name.replace(/\s*\([^)]*\)\s*$/, "")}
          width="100%"
          height={160}
        />
      </div>

      {/* Header */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`Inspect ${item.item_name} details`}
        className="flex items-start gap-3 p-4 pb-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze"
        onClick={() => onSelect(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(item);
          }
        }}
      >
        <div className="flex-1 min-w-0">
          <h3 className="font-mono text-sm font-normal text-ink tracking-wider uppercase truncate">
            {item.item_name.replace(/\s*\([^)]*\)\s*$/, "")}
          </h3>
          <span
            className="mt-1 inline-block rounded px-2 py-0.5 text-[11px] font-mono tracking-wide uppercase"
            style={{
              background: "rgba(0,229,255,0.12)",
              color: HUD.cyan,
              border: "1px solid rgba(0,229,255,0.2)",
            }}
          >
            {item.category}
          </span>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-2xl font-normal text-ink">
            &times;{formatNumber(item.quantity)}
          </div>
        </div>
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-4 px-4 py-2 text-[11px] font-mono text-body-mid">
        {item.origin_country && (
          <span>
            <span className="text-body-mid mr-1">ORIGIN</span>
            <span className="text-body">{item.origin_country}</span>
          </span>
        )}
        {item.year_inducted && (
          <span>
            <span className="text-body-mid mr-1">INDUCTED</span>
            <span className="text-body">{item.year_inducted}</span>
          </span>
        )}
        <span
          className="ml-auto rounded px-1.5 py-0.5 text-[11px] font-mono font-normal uppercase tracking-wider"
          style={{
            color: statusColor,
            border: `1px solid ${statusColor}33`,
            background: `${statusColor}11`,
          }}
        >
          {item.status}
        </span>
      </div>

      {/* Description */}
      {item.description && (
        <p className="px-4 py-2 text-xs text-body-mid leading-relaxed line-clamp-3">
          {item.description}
        </p>
      )}

      {/* Expand/collapse specs */}
      {specEntries.length > 0 && (
        <>
          <button
            onClick={() => setExpanded(!expanded)}
            className="mx-4 mb-2 mt-1 flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-accent-twilight/70 hover:text-accent-twilight transition-colors"
          >
            <span
              className="inline-block transition-transform"
              style={{ transform: expanded ? "rotate(90deg)" : "rotate(0deg)" }}
            >
              &#9654;
            </span>
            {expanded ? "HIDE SPECIFICATIONS" : "VIEW SPECIFICATIONS"}
          </button>

          {expanded && (
            <div className="mx-4 mb-4 rounded border border-accent-breeze/15 bg-canvas p-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {specEntries.map(({ label, value }) => (
                  <div key={label} className="flex flex-col">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-ink/50">
                      {label}
                    </span>
                    <span className="text-[11px] font-mono text-ink leading-tight">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */

export default function InventoryPage() {
  const router = useRouter();
  const [detail, setDetail] = useState<CountryInventoryDetail | null>(null);
  const [selectedIso, setSelectedIso] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [activeBranch, setActiveBranch] = useState<Branch>("army");
  const [sortKey, setSortKey] = useState<SortKey>("quantity");
  const [equipSearch, setEquipSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState<EquipmentItem | null>(null);

  // Load overview
  const { data: overviewData, loading: overviewLoading, error: overviewError } = useApiData<CountryInventoryOverview[]>('/api/inventory', []);
  const overview = useMemo(() => overviewData || [], [overviewData]);
  const loading = overviewLoading;

  // Load detail when country is selected
  const selectCountry = useCallback((iso: string) => {
    setSelectedIso(iso);
    setDetailLoading(true);
    setActiveBranch("army");
    setEquipSearch("");
    getCountryInventory(iso)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setDetailLoading(false));
  }, []);

  // Filter countries
  const filteredCountries = useMemo(() => {
    if (!search) return overview;
    const q = search.toLowerCase();
    return overview.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso_code.toLowerCase().includes(q)
    );
  }, [overview, search]);

  // Get equipment for active branch, sorted and filtered
  const branchEquipment = useMemo(() => {
    if (!detail) return [];
    const items = [...detail.equipment_by_branch[activeBranch]];

    // Filter by equipment search
    const filtered = equipSearch
      ? items.filter(
          (e) =>
            e.item_name.toLowerCase().includes(equipSearch.toLowerCase()) ||
            e.category.toLowerCase().includes(equipSearch.toLowerCase())
        )
      : items;

    // Sort
    filtered.sort((a, b) => {
      if (sortKey === "quantity") return b.quantity - a.quantity;
      if (sortKey === "name") return a.item_name.localeCompare(b.item_name);
      if (sortKey === "year")
        return (b.year_inducted || 0) - (a.year_inducted || 0);
      return 0;
    });

    return filtered;
  }, [detail, activeBranch, sortKey, equipSearch]);

  // Count equipment per branch
  const branchCounts = useMemo(() => {
    if (!detail) return { army: 0, navy: 0, air_force: 0 };
    return {
      army: detail.equipment_by_branch.army.length,
      navy: detail.equipment_by_branch.navy.length,
      air_force: detail.equipment_by_branch.air_force.length,
    };
  }, [detail]);

  const totalItems = useMemo(() => {
    if (!detail) return 0;
    return (
      detail.equipment_by_branch.army.reduce((s, e) => s + e.quantity, 0) +
      detail.equipment_by_branch.navy.reduce((s, e) => s + e.quantity, 0) +
      detail.equipment_by_branch.air_force.reduce((s, e) => s + e.quantity, 0)
    );
  }, [detail]);

  return (
    <PageWrapper title="ARSENAL DATABASE" subtitle="GLOBAL MILITARY INVENTORY AND EQUIPMENT TRACKING">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (selectedIso) {
                  setSelectedIso(null);
                  setDetail(null);
                } else {
                  router.push("/");
                }
              }}
              className="text-body-mid hover:text-body font-mono text-xs tracking-wider transition-colors"
            >
              {selectedIso ? "\u2190 ALL COUNTRIES" : "\u2190 HOME"}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/orbat"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-normal tracking-wider border border-accent-sunset/30 rounded text-accent-sunset hover:bg-canvas-soft transition-colors"
            >
              COMPARE FORCES
            </Link>
          </div>
        </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {/* -- Country Selector -- */}
        {!selectedIso && (
          <>
            {/* Search */}
            <div className="mb-6">
              <div className="relative max-w-md">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-body-mid font-mono text-xs">
                  {">"}
                </span>
                <input
                  aria-label="Search countries"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search countries..."
                  className="w-full bg-canvas-card border border-hairline rounded-sm pl-8 pr-4 py-2.5 font-mono text-sm text-ink placeholder:text-body-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-accent-breeze/40 transition-colors"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="font-mono text-sm text-ink animate-pulse tracking-wider">
                  LOADING ARSENAL DATA...
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredCountries.map((c) => (
                  <button
                    key={c.iso_code}
                    onClick={() => selectCountry(c.iso_code)}
                    className="group flex flex-col items-center gap-2 rounded-sm border border-hairline bg-canvas-card p-5 text-center transition-all hover:border-hairline hover:bg-canvas-soft"
                  >
                    <span className="text-4xl">{c.flag}</span>
                    <span className="font-mono text-sm font-normal tracking-wider text-ink group-hover:text-ink transition-colors">
                      {c.name.toUpperCase()}
                    </span>
                    <span className="font-mono text-[11px] text-body-mid tracking-wider">
                      {c.region || ""}
                    </span>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="font-mono text-lg font-normal text-ink">
                        {formatNumber(c.total_equipment)}
                      </span>
                      <span className="font-mono text-[11px] text-body-mid uppercase tracking-wider">
                        assets
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-body-mid">
                      Budget: {formatBudget(c.defense_budget_usd)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {/* -- Country Detail View -- */}
        {selectedIso && (
          <>
            {detailLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="font-mono text-sm text-ink animate-pulse tracking-wider">
                  LOADING INVENTORY...
                </div>
              </div>
            ) : detail ? (
              <>
                {/* Country header */}
                <div className="mb-6 rounded-sm border border-hairline bg-canvas-card p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-5xl">{detail.country.flag}</span>
                    <div>
                      <h2 className="font-mono text-xl font-normal tracking-wider text-ink">
                        {detail.country.name.toUpperCase()}
                      </h2>
                      <p className="font-mono text-xs text-body-mid tracking-wider">
                        {detail.country.iso_code} &middot;{" "}
                        {detail.country.region || ""}
                      </p>
                    </div>
                    <div className="ml-auto flex flex-wrap gap-6 text-center">
                      <div>
                        <div className="font-mono text-lg font-normal text-ink">
                          {formatBudget(detail.defense_budget_usd)}
                        </div>
                        <div className="font-mono text-[11px] text-body-mid uppercase tracking-wider">
                          Defense Budget
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-lg font-normal text-accent-sunset">
                          {formatNumber(detail.total_personnel)}
                        </div>
                        <div className="font-mono text-[11px] text-body-mid uppercase tracking-wider">
                          Total Personnel
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-lg font-normal text-accent-twilight">
                          {formatNumber(totalItems)}
                        </div>
                        <div className="font-mono text-[11px] text-body-mid uppercase tracking-wider">
                          Equipment Items
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Branch tabs */}
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  {(
                    [
                      ["army", "ARMY", "\u{1F396}\uFE0F"],
                      ["navy", "NAVY", "\u2693"],
                      ["air_force", "AIR FORCE", "\u2708\uFE0F"],
                    ] as [Branch, string, string][]
                  ).map(([branch, label, emoji]) => (
                    <button
                      key={branch}
                      onClick={() => setActiveBranch(branch)}
                      className={`flex items-center gap-1.5 rounded px-4 py-2 font-mono text-xs font-normal tracking-wider transition-all ${ activeBranch === branch ? "bg-accent-breeze/15 text-ink border border-hairline" : "text-body-mid border border-hairline hover:text-body hover:border-white/20" }`}
                    >
                      <span>{emoji}</span>
                      {label}
                      <span className="ml-1 text-[11px] opacity-60">
                        ({branchCounts[branch]})
                      </span>
                    </button>
                  ))}

                  {/* Sort + search controls */}
                  <div className="ml-auto flex items-center gap-3">
                    <input
                      aria-label="Filter equipment"
                      value={equipSearch}
                      onChange={(e) => setEquipSearch(e.target.value)}
                      placeholder="Filter equipment..."
                      className="bg-canvas-card border border-hairline rounded px-3 py-1.5 font-mono text-[11px] text-ink placeholder:text-body-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-accent-breeze/40 w-48 transition-colors"
                    />
                    <select
                      aria-label="Sort equipment"
                      value={sortKey}
                      onChange={(e) => setSortKey(e.target.value as SortKey)}
                      className="bg-canvas-card border border-hairline rounded px-2 py-1.5 font-mono text-[11px] text-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-breeze focus:border-accent-breeze/40 transition-colors"
                    >
                      <option value="quantity">Sort: Quantity</option>
                      <option value="name">Sort: Name</option>
                      <option value="year">Sort: Year</option>
                    </select>
                  </div>
                </div>

                {/* Equipment grid */}
                {branchEquipment.length === 0 ? (
                  <div className="py-16 text-center font-mono text-sm text-body-mid tracking-wider">
                    NO EQUIPMENT DATA FOR THIS BRANCH
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {branchEquipment.map((item) => (
                      <EquipmentCard
                        key={item.item_name}
                        item={item}
                        onSelect={setSelectedItem}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="py-20 text-center font-mono text-sm text-hostile tracking-wider">
                FAILED TO LOAD INVENTORY DATA
              </div>
            )}
          </>
        )}
      </div>

      {/* Equipment Detail Modal */}
      {selectedItem && (
        <EquipmentDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
        />
      )}
      </div>
    </PageWrapper>
  );
}
