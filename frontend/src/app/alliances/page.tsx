"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

/* ------------------------------------------------------------------ */
/*  Alliance data (static — from seed)                                 */
/* ------------------------------------------------------------------ */

const ALLIANCE_DATA: Record<string, string[]> = {
  NATO: [
    "USA","GBR","FRA","DEU","ITA","CAN","TUR","POL","ESP","NLD",
    "BEL","GRC","CZE","PRT","HUN","ROU","BGR","DNK","SVK","NOR",
    "HRV","LVA","EST","LTU","SVN","ALB","ISL","MNE","MKD","FIN","SWE",
  ],
  QUAD: ["USA","IND","JPN","AUS"],
  AUKUS: ["USA","GBR","AUS"],
  CSTO: ["RUS","BLR","KAZ","ARM","KGZ","TJK"],
  "Five Eyes": ["USA","GBR","CAN","AUS","NZL"],
  SCO: ["CHN","RUS","KAZ","KGZ","TJK","UZB","IND","PAK","IRN"],
};

/* ------------------------------------------------------------------ */
/*  Color / metadata per alliance                                      */
/* ------------------------------------------------------------------ */

interface AllianceMeta {
  color: string;
  label: string;
}

const ALLIANCE_META: Record<string, AllianceMeta> = {
  NATO:       { color: "#3b82f6", label: "NATO" },
  QUAD:       { color: "#00e5ff", label: "QUAD" },
  SCO:        { color: "#ff0040", label: "SCO" },
  AUKUS:      { color: "#ffbf00", label: "AUKUS" },
  CSTO:       { color: "#f97316", label: "CSTO" },
  "Five Eyes": { color: "#00ff41", label: "Five Eyes" },
};

const ALLIANCE_KEYS = Object.keys(ALLIANCE_META);

/* ------------------------------------------------------------------ */
/*  Country metadata                                                    */
/* ------------------------------------------------------------------ */

interface CountryInfo {
  name: string;
  iso: string;
  flag: string;
  region: string;
  /** Approximate military power 0-1 for node sizing */
  strength: number;
  /** Geographic rough position for initial layout */
  geoX: number;
  geoY: number;
}

const COUNTRIES: Record<string, CountryInfo> = {
  // Major powers
  USA: { name: "United States", iso: "USA", flag: "\u{1F1FA}\u{1F1F8}", region: "North America", strength: 1.0, geoX: 0.15, geoY: 0.45 },
  GBR: { name: "United Kingdom", iso: "GBR", flag: "\u{1F1EC}\u{1F1E7}", region: "Europe", strength: 0.65, geoX: 0.38, geoY: 0.28 },
  FRA: { name: "France", iso: "FRA", flag: "\u{1F1EB}\u{1F1F7}", region: "Europe", strength: 0.62, geoX: 0.38, geoY: 0.34 },
  DEU: { name: "Germany", iso: "DEU", flag: "\u{1F1E9}\u{1F1EA}", region: "Europe", strength: 0.55, geoX: 0.42, geoY: 0.30 },
  ITA: { name: "Italy", iso: "ITA", flag: "\u{1F1EE}\u{1F1F9}", region: "Europe", strength: 0.45, geoX: 0.43, geoY: 0.38 },
  CAN: { name: "Canada", iso: "CAN", flag: "\u{1F1E8}\u{1F1E6}", region: "North America", strength: 0.35, geoX: 0.13, geoY: 0.25 },
  TUR: { name: "Turkey", iso: "TUR", flag: "\u{1F1F9}\u{1F1F7}", region: "Middle East", strength: 0.50, geoX: 0.52, geoY: 0.40 },
  POL: { name: "Poland", iso: "POL", flag: "\u{1F1F5}\u{1F1F1}", region: "Europe", strength: 0.35, geoX: 0.45, geoY: 0.28 },
  ESP: { name: "Spain", iso: "ESP", flag: "\u{1F1EA}\u{1F1F8}", region: "Europe", strength: 0.35, geoX: 0.35, geoY: 0.40 },
  NLD: { name: "Netherlands", iso: "NLD", flag: "\u{1F1F3}\u{1F1F1}", region: "Europe", strength: 0.25, geoX: 0.40, geoY: 0.27 },
  BEL: { name: "Belgium", iso: "BEL", flag: "\u{1F1E7}\u{1F1EA}", region: "Europe", strength: 0.20, geoX: 0.39, geoY: 0.29 },
  GRC: { name: "Greece", iso: "GRC", flag: "\u{1F1EC}\u{1F1F7}", region: "Europe", strength: 0.30, geoX: 0.47, geoY: 0.42 },
  CZE: { name: "Czechia", iso: "CZE", flag: "\u{1F1E8}\u{1F1FF}", region: "Europe", strength: 0.20, geoX: 0.43, geoY: 0.30 },
  PRT: { name: "Portugal", iso: "PRT", flag: "\u{1F1F5}\u{1F1F9}", region: "Europe", strength: 0.18, geoX: 0.33, geoY: 0.40 },
  HUN: { name: "Hungary", iso: "HUN", flag: "\u{1F1ED}\u{1F1FA}", region: "Europe", strength: 0.18, geoX: 0.45, geoY: 0.34 },
  ROU: { name: "Romania", iso: "ROU", flag: "\u{1F1F7}\u{1F1F4}", region: "Europe", strength: 0.22, geoX: 0.48, geoY: 0.34 },
  BGR: { name: "Bulgaria", iso: "BGR", flag: "\u{1F1E7}\u{1F1EC}", region: "Europe", strength: 0.18, geoX: 0.48, geoY: 0.38 },
  DNK: { name: "Denmark", iso: "DNK", flag: "\u{1F1E9}\u{1F1F0}", region: "Europe", strength: 0.18, geoX: 0.41, geoY: 0.22 },
  SVK: { name: "Slovakia", iso: "SVK", flag: "\u{1F1F8}\u{1F1F0}", region: "Europe", strength: 0.15, geoX: 0.44, geoY: 0.32 },
  NOR: { name: "Norway", iso: "NOR", flag: "\u{1F1F3}\u{1F1F4}", region: "Europe", strength: 0.22, geoX: 0.40, geoY: 0.16 },
  HRV: { name: "Croatia", iso: "HRV", flag: "\u{1F1ED}\u{1F1F7}", region: "Europe", strength: 0.14, geoX: 0.44, geoY: 0.37 },
  LVA: { name: "Latvia", iso: "LVA", flag: "\u{1F1F1}\u{1F1FB}", region: "Europe", strength: 0.10, geoX: 0.47, geoY: 0.20 },
  EST: { name: "Estonia", iso: "EST", flag: "\u{1F1EA}\u{1F1EA}", region: "Europe", strength: 0.10, geoX: 0.47, geoY: 0.17 },
  LTU: { name: "Lithuania", iso: "LTU", flag: "\u{1F1F1}\u{1F1F9}", region: "Europe", strength: 0.12, geoX: 0.46, geoY: 0.22 },
  SVN: { name: "Slovenia", iso: "SVN", flag: "\u{1F1F8}\u{1F1EE}", region: "Europe", strength: 0.10, geoX: 0.43, geoY: 0.36 },
  ALB: { name: "Albania", iso: "ALB", flag: "\u{1F1E6}\u{1F1F1}", region: "Europe", strength: 0.08, geoX: 0.46, geoY: 0.42 },
  ISL: { name: "Iceland", iso: "ISL", flag: "\u{1F1EE}\u{1F1F8}", region: "Europe", strength: 0.05, geoX: 0.30, geoY: 0.12 },
  MNE: { name: "Montenegro", iso: "MNE", flag: "\u{1F1F2}\u{1F1EA}", region: "Europe", strength: 0.06, geoX: 0.45, geoY: 0.40 },
  MKD: { name: "North Macedonia", iso: "MKD", flag: "\u{1F1F2}\u{1F1F0}", region: "Europe", strength: 0.07, geoX: 0.46, geoY: 0.41 },
  FIN: { name: "Finland", iso: "FIN", flag: "\u{1F1EB}\u{1F1EE}", region: "Europe", strength: 0.25, geoX: 0.48, geoY: 0.14 },
  SWE: { name: "Sweden", iso: "SWE", flag: "\u{1F1F8}\u{1F1EA}", region: "Europe", strength: 0.25, geoX: 0.43, geoY: 0.16 },
  // Asia-Pacific
  IND: { name: "India", iso: "IND", flag: "\u{1F1EE}\u{1F1F3}", region: "South Asia", strength: 0.75, geoX: 0.68, geoY: 0.52 },
  JPN: { name: "Japan", iso: "JPN", flag: "\u{1F1EF}\u{1F1F5}", region: "East Asia", strength: 0.60, geoX: 0.88, geoY: 0.38 },
  AUS: { name: "Australia", iso: "AUS", flag: "\u{1F1E6}\u{1F1FA}", region: "Oceania", strength: 0.40, geoX: 0.85, geoY: 0.78 },
  NZL: { name: "New Zealand", iso: "NZL", flag: "\u{1F1F3}\u{1F1FF}", region: "Oceania", strength: 0.12, geoX: 0.92, geoY: 0.82 },
  CHN: { name: "China", iso: "CHN", flag: "\u{1F1E8}\u{1F1F3}", region: "East Asia", strength: 0.85, geoX: 0.78, geoY: 0.42 },
  PAK: { name: "Pakistan", iso: "PAK", flag: "\u{1F1F5}\u{1F1F0}", region: "South Asia", strength: 0.45, geoX: 0.65, geoY: 0.48 },
  // Russia / Central Asia
  RUS: { name: "Russia", iso: "RUS", flag: "\u{1F1F7}\u{1F1FA}", region: "Eurasia", strength: 0.80, geoX: 0.60, geoY: 0.18 },
  BLR: { name: "Belarus", iso: "BLR", flag: "\u{1F1E7}\u{1F1FE}", region: "Europe", strength: 0.18, geoX: 0.50, geoY: 0.24 },
  KAZ: { name: "Kazakhstan", iso: "KAZ", flag: "\u{1F1F0}\u{1F1FF}", region: "Central Asia", strength: 0.22, geoX: 0.62, geoY: 0.30 },
  ARM: { name: "Armenia", iso: "ARM", flag: "\u{1F1E6}\u{1F1F2}", region: "Caucasus", strength: 0.10, geoX: 0.55, geoY: 0.38 },
  KGZ: { name: "Kyrgyzstan", iso: "KGZ", flag: "\u{1F1F0}\u{1F1EC}", region: "Central Asia", strength: 0.08, geoX: 0.65, geoY: 0.34 },
  TJK: { name: "Tajikistan", iso: "TJK", flag: "\u{1F1F9}\u{1F1EF}", region: "Central Asia", strength: 0.07, geoX: 0.66, geoY: 0.38 },
  UZB: { name: "Uzbekistan", iso: "UZB", flag: "\u{1F1FA}\u{1F1FF}", region: "Central Asia", strength: 0.15, geoX: 0.63, geoY: 0.35 },
  IRN: { name: "Iran", iso: "IRN", flag: "\u{1F1EE}\u{1F1F7}", region: "Middle East", strength: 0.45, geoX: 0.58, geoY: 0.46 },
};

/* ------------------------------------------------------------------ */
/*  Derived structures                                                  */
/* ------------------------------------------------------------------ */

/** All unique country ISO codes */
const ALL_COUNTRIES = Array.from(
  new Set(Object.values(ALLIANCE_DATA).flat()),
);

/** Map country -> list of alliances */
function getAlliancesFor(iso: string): string[] {
  return ALLIANCE_KEYS.filter((a) => ALLIANCE_DATA[a].includes(iso));
}

/** Edge list: pairs of countries sharing an alliance */
interface Edge {
  from: string;
  to: string;
  alliance: string;
}

function buildEdges(): Edge[] {
  const edges: Edge[] = [];
  for (const alliance of ALLIANCE_KEYS) {
    const members = ALLIANCE_DATA[alliance];
    for (let i = 0; i < members.length; i++) {
      for (let j = i + 1; j < members.length; j++) {
        edges.push({ from: members[i], to: members[j], alliance });
      }
    }
  }
  return edges;
}

/* ------------------------------------------------------------------ */
/*  Force-directed layout (simple spring model)                        */
/* ------------------------------------------------------------------ */

interface NodePos {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

function computeLayout(
  width: number,
  height: number,
): Record<string, { x: number; y: number }> {
  const pad = 60;
  const w = width - pad * 2;
  const h = height - pad * 2;

  // Init positions from geographic hint
  const pos: Record<string, NodePos> = {};
  for (const iso of ALL_COUNTRIES) {
    const c = COUNTRIES[iso];
    if (c) {
      pos[iso] = {
        x: pad + c.geoX * w,
        y: pad + c.geoY * h,
        vx: 0,
        vy: 0,
      };
    } else {
      pos[iso] = {
        x: pad + Math.random() * w,
        y: pad + Math.random() * h,
        vx: 0,
        vy: 0,
      };
    }
  }

  const edges = buildEdges();

  // Simple force simulation: 30 iterations
  const repulsion = 2000;
  const springK = 0.005;
  const springLen = 80;
  const damping = 0.85;

  for (let iter = 0; iter < 30; iter++) {
    // Repulsion between all nodes
    const isoList = ALL_COUNTRIES;
    for (let i = 0; i < isoList.length; i++) {
      for (let j = i + 1; j < isoList.length; j++) {
        const a = pos[isoList[i]];
        const b = pos[isoList[j]];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = repulsion / (dist * dist);
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    // Spring attraction for edges
    for (const edge of edges) {
      const a = pos[edge.from];
      const b = pos[edge.to];
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const force = springK * (dist - springLen);
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    // Apply velocities with damping and boundary clamping
    for (const iso of isoList) {
      const n = pos[iso];
      n.vx *= damping;
      n.vy *= damping;
      n.x += n.vx;
      n.y += n.vy;
      // Clamp
      n.x = Math.max(pad, Math.min(width - pad, n.x));
      n.y = Math.max(pad, Math.min(height - pad, n.y));
    }
  }

  const result: Record<string, { x: number; y: number }> = {};
  for (const iso of ALL_COUNTRIES) {
    result[iso] = { x: pos[iso].x, y: pos[iso].y };
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Main Page Component                                                */
/* ------------------------------------------------------------------ */

export default function AllianceNetworkPage() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [svgWidth, setSvgWidth] = useState(1200);
  const svgHeight = 600;

  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [hoveredAlliance, setHoveredAlliance] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [visibleAlliances, setVisibleAlliances] = useState<Set<string>>(
    () => new Set(ALLIANCE_KEYS),
  );

  // Responsive width
  useEffect(() => {
    function measure() {
      if (containerRef.current) {
        setSvgWidth(containerRef.current.clientWidth);
      }
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Compute layout once based on current width
  const positions = useMemo(
    () => computeLayout(svgWidth, svgHeight),
    [svgWidth],
  );

  const edges = useMemo(() => buildEdges(), []);

  // Determine which edges and nodes are highlighted
  const highlightedCountries = useMemo(() => {
    const set = new Set<string>();
    if (hoveredCountry) {
      set.add(hoveredCountry);
      for (const a of ALLIANCE_KEYS) {
        if (ALLIANCE_DATA[a].includes(hoveredCountry)) {
          for (const m of ALLIANCE_DATA[a]) set.add(m);
        }
      }
    }
    if (hoveredAlliance) {
      for (const m of ALLIANCE_DATA[hoveredAlliance] || []) set.add(m);
    }
    return set;
  }, [hoveredCountry, hoveredAlliance]);

  const highlightedEdges = useMemo(() => {
    const set = new Set<string>();
    if (hoveredCountry) {
      for (const e of edges) {
        if (e.from === hoveredCountry || e.to === hoveredCountry) {
          set.add(`${e.from}-${e.to}-${e.alliance}`);
        }
      }
    }
    if (hoveredAlliance) {
      for (const e of edges) {
        if (e.alliance === hoveredAlliance) {
          set.add(`${e.from}-${e.to}-${e.alliance}`);
        }
      }
    }
    return set;
  }, [hoveredCountry, hoveredAlliance, edges]);

  const isHighlighting = hoveredCountry !== null || hoveredAlliance !== null;

  const toggleAlliance = useCallback((alliance: string) => {
    setVisibleAlliances((prev) => {
      const next = new Set(prev);
      if (next.has(alliance)) {
        next.delete(alliance);
      } else {
        next.add(alliance);
      }
      return next;
    });
  }, []);

  // Country info for selected
  const selectedInfo = selectedCountry ? COUNTRIES[selectedCountry] : null;
  const selectedAlliances = selectedCountry
    ? getAlliancesFor(selectedCountry)
    : [];
  const selectedPartners = useMemo(() => {
    if (!selectedCountry) return 0;
    const partners = new Set<string>();
    for (const a of selectedAlliances) {
      for (const m of ALLIANCE_DATA[a]) {
        if (m !== selectedCountry) partners.add(m);
      }
    }
    return partners.size;
  }, [selectedCountry, selectedAlliances]);

  // Node radius based on strength
  function nodeRadius(iso: string): number {
    const c = COUNTRIES[iso];
    const str = c?.strength ?? 0.15;
    return 6 + str * 14; // 6 to 20
  }

  // Primary alliance color for a country (first alliance in the list)
  function primaryColor(iso: string): string {
    const alliances = getAlliancesFor(iso);
    if (alliances.length === 0) return "#555";
    return ALLIANCE_META[alliances[0]]?.color ?? "#555";
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-gray-100">
      {/* Header */}
      <header className="border-b border-white/10 px-6 py-4">
        <div className="flex items-center justify-between max-w-[1600px] mx-auto">
          <div>
            <Link
              href="/"
              className="text-xs font-mono text-gray-500 tracking-widest hover:text-[#00ff41] transition-colors"
            >
              KSHETRANETRA
            </Link>
            <h1
              className="text-lg font-bold tracking-wider mt-1"
              style={{ fontFamily: "Orbitron, sans-serif", color: "#00e5ff" }}
            >
              ALLIANCE NETWORK{" "}
              <span className="text-gray-500 text-sm font-normal">
                // GEOPOLITICAL INTELLIGENCE
              </span>
            </h1>
          </div>
          <div className="flex gap-3">
            <Link
              href="/inventory"
              className="px-3 py-1.5 text-xs font-mono tracking-wider border border-white/10 rounded hover:border-[#00e5ff]/40 hover:text-[#00e5ff] transition-colors"
            >
              ARSENAL
            </Link>
            <Link
              href="/compare"
              className="px-3 py-1.5 text-xs font-mono tracking-wider border border-white/10 rounded hover:border-[#00e5ff]/40 hover:text-[#00e5ff] transition-colors"
            >
              COMPARE
            </Link>
            <Link
              href="/analytics"
              className="px-3 py-1.5 text-xs font-mono tracking-wider border border-white/10 rounded hover:border-[#00e5ff]/40 hover:text-[#00e5ff] transition-colors"
            >
              ANALYTICS
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-[1600px] mx-auto px-6 py-6">
        <div className="flex gap-6">
          {/* Main graph area */}
          <div className="flex-1" ref={containerRef}>
            {/* SVG Network Graph */}
            <div
              className="relative rounded-lg overflow-hidden"
              style={{
                border: "1px solid rgba(0, 229, 255, 0.15)",
                background:
                  "linear-gradient(180deg, rgba(10,10,10,1) 0%, rgba(8,14,20,1) 100%)",
              }}
            >
              {/* Grid background overlay */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(0,229,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.03) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                }}
              />

              <svg
                ref={svgRef}
                width={svgWidth}
                height={svgHeight}
                className="relative z-10"
                onClick={(e) => {
                  // Click on empty space deselects
                  if ((e.target as Element).tagName === "svg") {
                    setSelectedCountry(null);
                  }
                }}
              >
                {/* Edges */}
                {edges.map((edge) => {
                  if (!visibleAlliances.has(edge.alliance)) return null;
                  const from = positions[edge.from];
                  const to = positions[edge.to];
                  if (!from || !to) return null;

                  const edgeKey = `${edge.from}-${edge.to}-${edge.alliance}`;
                  const meta = ALLIANCE_META[edge.alliance];
                  const isEdgeHighlighted = highlightedEdges.has(edgeKey);
                  const opacity = isHighlighting
                    ? isEdgeHighlighted
                      ? 0.6
                      : 0.04
                    : 0.12;

                  return (
                    <line
                      key={edgeKey}
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={meta?.color ?? "#555"}
                      strokeWidth={isEdgeHighlighted ? 1.5 : 0.5}
                      opacity={opacity}
                      style={{ transition: "opacity 0.2s, stroke-width 0.2s" }}
                    />
                  );
                })}

                {/* Nodes */}
                {ALL_COUNTRIES.map((iso) => {
                  const pos = positions[iso];
                  if (!pos) return null;
                  const r = nodeRadius(iso);
                  const color = primaryColor(iso);
                  const info = COUNTRIES[iso];
                  const isNodeHighlighted = highlightedCountries.has(iso);
                  const isSelected = selectedCountry === iso;
                  const nodeOpacity = isHighlighting
                    ? isNodeHighlighted
                      ? 1
                      : 0.15
                    : 0.9;

                  return (
                    <g
                      key={iso}
                      style={{
                        cursor: "pointer",
                        transition: "opacity 0.2s",
                        opacity: nodeOpacity,
                      }}
                      onMouseEnter={() => setHoveredCountry(iso)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCountry((prev) =>
                          prev === iso ? null : iso,
                        );
                      }}
                    >
                      {/* Glow effect for highlighted/selected */}
                      {(isNodeHighlighted || isSelected) && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={r + 6}
                          fill="none"
                          stroke={color}
                          strokeWidth={1}
                          opacity={0.4}
                          style={{
                            filter: `drop-shadow(0 0 6px ${color})`,
                          }}
                        />
                      )}

                      {/* Selection ring */}
                      {isSelected && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={r + 10}
                          fill="none"
                          stroke={color}
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                          opacity={0.7}
                        >
                          <animateTransform
                            attributeName="transform"
                            type="rotate"
                            from={`0 ${pos.x} ${pos.y}`}
                            to={`360 ${pos.x} ${pos.y}`}
                            dur="8s"
                            repeatCount="indefinite"
                          />
                        </circle>
                      )}

                      {/* Main node circle */}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={r}
                        fill={`${color}22`}
                        stroke={color}
                        strokeWidth={isSelected ? 2 : 1.2}
                        style={{
                          filter:
                            isNodeHighlighted || isSelected
                              ? `drop-shadow(0 0 4px ${color})`
                              : undefined,
                        }}
                      />

                      {/* ISO label */}
                      <text
                        x={pos.x}
                        y={pos.y + r + 12}
                        textAnchor="middle"
                        fill={
                          isNodeHighlighted || isSelected ? "#e0e0e0" : "#666"
                        }
                        fontSize={9}
                        fontFamily="Space Mono, monospace"
                        style={{ transition: "fill 0.2s" }}
                      >
                        {iso}
                      </text>

                      {/* Flag inside large nodes */}
                      {r >= 10 && info && (
                        <text
                          x={pos.x}
                          y={pos.y + 4}
                          textAnchor="middle"
                          fontSize={r * 0.8}
                          style={{ pointerEvents: "none" }}
                        >
                          {info.flag}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Scanline effect overlay */}
                <defs>
                  <pattern
                    id="scanlines"
                    width="4"
                    height="4"
                    patternUnits="userSpaceOnUse"
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="4"
                      y2="0"
                      stroke="rgba(0,229,255,0.015)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect
                  width={svgWidth}
                  height={svgHeight}
                  fill="url(#scanlines)"
                  className="pointer-events-none"
                />
              </svg>

              {/* Status bar */}
              <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-4 py-1.5 bg-black/60 backdrop-blur-sm border-t border-white/5">
                <span className="text-[10px] font-mono text-gray-500 tracking-wider">
                  NODES: {ALL_COUNTRIES.length} | ALLIANCES:{" "}
                  {ALLIANCE_KEYS.length} | CONNECTIONS: {edges.length}
                </span>
                <span className="text-[10px] font-mono text-[#00ff41]/60 tracking-wider">
                  NETWORK ACTIVE
                </span>
              </div>
            </div>

            {/* Country info panel (bottom) */}
            {selectedInfo && (
              <div
                className="mt-4 rounded-lg p-4"
                style={{
                  border: "1px solid rgba(0, 229, 255, 0.15)",
                  background:
                    "linear-gradient(180deg, rgba(10,15,25,0.95) 0%, rgba(8,10,18,0.95) 100%)",
                }}
              >
                <div className="flex items-start gap-6">
                  {/* Country identity */}
                  <div className="flex-shrink-0">
                    <div className="text-4xl mb-1">{selectedInfo.flag}</div>
                    <div
                      className="text-xs font-mono tracking-wider text-gray-500"
                      style={{ fontFamily: "Space Mono, monospace" }}
                    >
                      {selectedInfo.iso}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3
                      className="text-sm font-bold tracking-wider mb-2"
                      style={{
                        fontFamily: "Orbitron, sans-serif",
                        color: "#00e5ff",
                      }}
                    >
                      {selectedInfo.name.toUpperCase()}
                    </h3>

                    <div className="grid grid-cols-3 gap-4 text-xs font-mono">
                      {/* Region */}
                      <div>
                        <div className="text-gray-500 tracking-wider mb-0.5">
                          REGION
                        </div>
                        <div className="text-gray-300">
                          {selectedInfo.region}
                        </div>
                      </div>

                      {/* Alliance partners */}
                      <div>
                        <div className="text-gray-500 tracking-wider mb-0.5">
                          ALLIANCE PARTNERS
                        </div>
                        <div className="text-gray-300">{selectedPartners}</div>
                      </div>

                      {/* Strength */}
                      <div>
                        <div className="text-gray-500 tracking-wider mb-0.5">
                          MILITARY STRENGTH
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${selectedInfo.strength * 100}%`,
                                background: `linear-gradient(90deg, ${primaryColor(selectedCountry!)}, ${primaryColor(selectedCountry!)}88)`,
                              }}
                            />
                          </div>
                          <span className="text-gray-400 text-[10px]">
                            {(selectedInfo.strength * 100).toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Alliance badges */}
                    <div className="mt-3">
                      <div className="text-gray-500 text-[10px] font-mono tracking-wider mb-1.5">
                        MEMBER OF
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {selectedAlliances.length === 0 && (
                          <span className="text-gray-600 text-xs font-mono">
                            No alliances
                          </span>
                        )}
                        {selectedAlliances.map((a) => (
                          <span
                            key={a}
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono tracking-wider"
                            style={{
                              background: `${ALLIANCE_META[a].color}15`,
                              border: `1px solid ${ALLIANCE_META[a].color}40`,
                              color: ALLIANCE_META[a].color,
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                background: ALLIANCE_META[a].color,
                              }}
                            />
                            {ALLIANCE_META[a].label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Alliance legend panel (right side) */}
          <div
            className="w-64 flex-shrink-0 rounded-lg p-4 self-start"
            style={{
              border: "1px solid rgba(0, 229, 255, 0.15)",
              background:
                "linear-gradient(180deg, rgba(10,15,25,0.95) 0%, rgba(8,10,18,0.95) 100%)",
            }}
          >
            <h2
              className="text-xs font-bold tracking-wider mb-4"
              style={{
                fontFamily: "Orbitron, sans-serif",
                color: "#00e5ff",
              }}
            >
              ALLIANCE REGISTRY
            </h2>

            <div className="space-y-1">
              {ALLIANCE_KEYS.map((alliance) => {
                const meta = ALLIANCE_META[alliance];
                const members = ALLIANCE_DATA[alliance];
                const isVisible = visibleAlliances.has(alliance);
                const isHovered = hoveredAlliance === alliance;

                return (
                  <div
                    key={alliance}
                    className="group"
                    onMouseEnter={() => setHoveredAlliance(alliance)}
                    onMouseLeave={() => setHoveredAlliance(null)}
                  >
                    <button
                      onClick={() => toggleAlliance(alliance)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded text-left transition-colors"
                      style={{
                        background: isHovered
                          ? `${meta.color}10`
                          : "transparent",
                        borderLeft: `2px solid ${isVisible ? meta.color : "transparent"}`,
                      }}
                    >
                      {/* Visibility toggle */}
                      <span
                        className="w-3 h-3 rounded-sm border flex items-center justify-center text-[8px]"
                        style={{
                          borderColor: isVisible
                            ? meta.color
                            : "rgba(255,255,255,0.15)",
                          background: isVisible ? `${meta.color}30` : "transparent",
                          color: meta.color,
                        }}
                      >
                        {isVisible ? "\u2713" : ""}
                      </span>

                      {/* Color dot */}
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{
                          background: meta.color,
                          boxShadow: isHovered
                            ? `0 0 8px ${meta.color}`
                            : "none",
                          opacity: isVisible ? 1 : 0.3,
                        }}
                      />

                      {/* Name */}
                      <span
                        className="text-xs font-mono tracking-wider flex-1"
                        style={{
                          color: isVisible ? "#ccc" : "#555",
                        }}
                      >
                        {meta.label}
                      </span>

                      {/* Member count */}
                      <span
                        className="text-[10px] font-mono"
                        style={{ color: `${meta.color}88` }}
                      >
                        {members.length}
                      </span>
                    </button>

                    {/* Expanded member list on hover */}
                    {isHovered && isVisible && (
                      <div className="px-3 py-1.5 ml-5 mb-1">
                        <div className="flex flex-wrap gap-1">
                          {members.map((m) => (
                            <span
                              key={m}
                              className="text-[9px] font-mono px-1 py-0.5 rounded"
                              style={{
                                background: `${meta.color}15`,
                                color: `${meta.color}cc`,
                              }}
                            >
                              {COUNTRIES[m]?.flag ?? ""} {m}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Stats footer */}
            <div className="mt-6 pt-4 border-t border-white/5">
              <div className="space-y-2 text-[10px] font-mono text-gray-500 tracking-wider">
                <div className="flex justify-between">
                  <span>TOTAL NATIONS</span>
                  <span className="text-gray-400">{ALL_COUNTRIES.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>MULTI-ALLIANCE</span>
                  <span className="text-gray-400">
                    {
                      ALL_COUNTRIES.filter((c) => getAlliancesFor(c).length > 1)
                        .length
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>KEY NODE</span>
                  <span className="text-[#00e5ff]">USA</span>
                </div>
              </div>
            </div>

            {/* Interactivity hints */}
            <div className="mt-4 pt-3 border-t border-white/5 text-[9px] font-mono text-gray-600 tracking-wider space-y-1">
              <div>HOVER node to trace links</div>
              <div>CLICK node for details</div>
              <div>TOGGLE alliance visibility</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
