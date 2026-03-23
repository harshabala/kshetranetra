"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { EventDetail } from "@/lib/types";

const typeColors: Record<string, string> = {
  combat: "text-kn-hostile",
  movement: "text-kn-highlight",
  diplomatic: "text-kn-neutral",
  supply: "text-kn-warning",
  naval: "text-kn-info",
  cyber: "text-kn-friendly",
};

type FilterCategory = "MILITARY" | "DIPLOMATIC" | "ECONOMIC" | "INTELLIGENCE" | "HUMANITARIAN";

const FILTER_CATEGORIES: FilterCategory[] = [
  "MILITARY",
  "DIPLOMATIC",
  "ECONOMIC",
  "INTELLIGENCE",
  "HUMANITARIAN",
];

const categoryKeywords: Record<FilterCategory, string[]> = {
  MILITARY: ["combat", "military", "attack", "strike", "troops", "forces", "weapon", "missile", "naval", "army", "navy", "air force", "artillery", "infantry", "battalion", "brigade", "deployment", "offensive", "defensive", "movement"],
  DIPLOMATIC: ["diplomatic", "diplomacy", "treaty", "agreement", "negotiation", "ambassador", "summit", "alliance", "sanction", "resolution", "ceasefire", "peace"],
  ECONOMIC: ["economic", "economy", "trade", "supply", "sanction", "embargo", "financial", "market", "oil", "energy", "infrastructure", "blockade", "commerce"],
  INTELLIGENCE: ["intelligence", "cyber", "espionage", "surveillance", "reconnaissance", "intercept", "covert", "classified", "signal", "radar", "satellite"],
  HUMANITARIAN: ["humanitarian", "civilian", "refugee", "evacuation", "aid", "relief", "medical", "casualty", "crisis", "displacement"],
};

function categorizeEvent(event: EventDetail): FilterCategory[] {
  const text = `${event.event_type} ${event.description} ${event.actors.join(" ")}`.toLowerCase();
  const matched: FilterCategory[] = [];
  for (const category of FILTER_CATEGORIES) {
    if (categoryKeywords[category].some((kw) => text.includes(kw))) {
      matched.push(category);
    }
  }
  return matched.length > 0 ? matched : ["MILITARY"];
}

function matchesSearch(event: EventDetail, search: string, simTime: string): boolean {
  if (!search) return true;
  const lower = search.toLowerCase();
  return (
    event.description.toLowerCase().includes(lower) ||
    event.event_type.toLowerCase().includes(lower) ||
    event.actors.some((a) => a.toLowerCase().includes(lower)) ||
    simTime.toLowerCase().includes(lower)
  );
}

function HighlightedText({ text, search }: { text: string; search: string }) {
  if (!search) return <>{text}</>;
  const lower = text.toLowerCase();
  const searchLower = search.toLowerCase();
  const idx = lower.indexOf(searchLower);
  if (idx === -1) return <>{text}</>;

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let pos = idx;
  let key = 0;

  while (pos !== -1 && cursor < text.length) {
    if (pos > cursor) {
      parts.push(<span key={key++}>{text.slice(cursor, pos)}</span>);
    }
    parts.push(
      <span key={key++} className="font-bold text-[#00ff41]">
        {text.slice(pos, pos + search.length)}
      </span>,
    );
    cursor = pos + search.length;
    pos = lower.indexOf(searchLower, cursor);
  }

  if (cursor < text.length) {
    parts.push(<span key={key++}>{text.slice(cursor)}</span>);
  }

  return <>{parts}</>;
}

const ITEM_HEIGHT = 80; // estimated height per event card in px
const BUFFER_COUNT = 5; // extra items to render above/below viewport
const VIRTUAL_THRESHOLD = 50; // virtualize when event count exceeds this

function EventCard({
  event,
  simTime,
  search,
}: {
  event: EventDetail;
  simTime: string;
  search: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-3 py-3">
      <div className="flex items-start gap-3 text-xs">
        <span
          className={`mt-1 h-2 w-2 shrink-0 rounded-full ${typeColors[event.event_type]?.replace("text-", "bg-") || "bg-gray-500"}`}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`font-mono text-[10px] tracking-[0.2em] ${typeColors[event.event_type] || "text-gray-500"}`}
            >
              <HighlightedText text={event.event_type.toUpperCase()} search={search} />
            </span>
            <span className="font-mono text-[10px] tracking-[0.2em] text-gray-600">{simTime}</span>
          </div>
          <p className="mt-2 text-sm leading-6 text-gray-300">
            <HighlightedText text={event.description} search={search} />
          </p>
        </div>
      </div>
    </div>
  );
}

function VirtualEventList({
  events,
  simTime,
  search,
}: {
  events: EventDetail[];
  simTime: string;
  search: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback(() => {
    if (scrollRef.current) {
      setScrollTop(scrollRef.current.scrollTop);
    }
  }, []);

  // For small lists, render all items normally (no virtualization overhead)
  if (events.length <= VIRTUAL_THRESHOLD) {
    return (
      <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto p-0" style={{ maxHeight: "100%" }}>
        {events.length === 0 ? (
          <p className="py-4 text-center font-mono text-[10px] tracking-[0.2em] text-gray-600">
            NO MATCHING EVENTS
          </p>
        ) : (
          events.map((event, i) => (
            <EventCard key={i} event={event} simTime={simTime} search={search} />
          ))
        )}
      </div>
    );
  }

  // Virtual scroll for large lists
  const containerHeight = scrollRef.current?.clientHeight || 400;
  const totalHeight = events.length * ITEM_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_HEIGHT) - BUFFER_COUNT);
  const visibleCount = Math.ceil(containerHeight / ITEM_HEIGHT) + BUFFER_COUNT * 2;
  const endIndex = Math.min(events.length, startIndex + visibleCount);
  const offsetTop = startIndex * ITEM_HEIGHT;

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto"
      style={{ maxHeight: "100%" }}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: "relative" }}>
        <div style={{ position: "absolute", top: offsetTop, left: 0, right: 0 }} className="space-y-2">
          {events.slice(startIndex, endIndex).map((event, i) => (
            <EventCard key={startIndex + i} event={event} simTime={simTime} search={search} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function EventFeed({ events, simTime }: { events: EventDetail[]; simTime: string }) {
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeFilters, setActiveFilters] = useState<Set<FilterCategory>>(new Set());
  const [sortNewestFirst, setSortNewestFirst] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput]);

  const handleClearSearch = useCallback(() => {
    setSearchInput("");
    setDebouncedSearch("");
  }, []);

  const toggleFilter = useCallback((category: FilterCategory) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  }, []);

  const clearFilters = useCallback(() => {
    setActiveFilters(new Set());
  }, []);

  const filteredEvents = useMemo(() => {
    let result = events.filter((event) => {
      // Search filter
      if (debouncedSearch && !matchesSearch(event, debouncedSearch, simTime)) {
        return false;
      }
      // Category filter (OR logic)
      if (activeFilters.size > 0) {
        const cats = categorizeEvent(event);
        if (!cats.some((c) => activeFilters.has(c))) {
          return false;
        }
      }
      return true;
    });

    // Sort
    if (sortNewestFirst) {
      result = [...result].reverse();
    }

    return result;
  }, [events, debouncedSearch, simTime, activeFilters, sortNewestFirst]);

  const filterCategoryColors: Record<FilterCategory, string> = {
    MILITARY: "border-kn-hostile/40 text-kn-hostile",
    DIPLOMATIC: "border-kn-neutral/40 text-kn-neutral",
    ECONOMIC: "border-kn-warning/40 text-kn-warning",
    INTELLIGENCE: "border-kn-friendly/40 text-kn-friendly",
    HUMANITARIAN: "border-kn-info/40 text-kn-info",
  };

  const filterCategoryActiveColors: Record<FilterCategory, string> = {
    MILITARY: "border-kn-hostile/60 bg-kn-hostile/15 text-kn-hostile shadow-[0_0_6px_rgba(255,0,0,0.2)]",
    DIPLOMATIC: "border-kn-neutral/60 bg-kn-neutral/15 text-kn-neutral shadow-[0_0_6px_rgba(128,128,128,0.2)]",
    ECONOMIC: "border-kn-warning/60 bg-kn-warning/15 text-kn-warning shadow-[0_0_6px_rgba(255,191,0,0.2)]",
    INTELLIGENCE: "border-kn-friendly/60 bg-kn-friendly/15 text-kn-friendly shadow-[0_0_6px_rgba(0,255,0,0.2)]",
    HUMANITARIAN: "border-kn-info/60 bg-kn-info/15 text-kn-info shadow-[0_0_6px_rgba(0,128,255,0.2)]",
  };

  const hasActiveFilters = activeFilters.size > 0 || debouncedSearch.length > 0;

  return (
    <div className="hud-panel rounded-none border-0 border-t border-white/10 bg-black/20 p-3">
      {/* Header */}
      <div className="mb-2 flex items-center justify-between">
        <p className="hud-kicker text-kn-warning">Event Stream</p>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <span className="font-mono text-[9px] tracking-[0.2em] text-[#00ff41]">
              {filteredEvents.length} / {events.length} EVENTS
            </span>
          )}
          <span className="font-mono text-[10px] tracking-[0.2em] text-gray-500">{simTime}</span>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative mb-2">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="SEARCH EVENTS..."
          className="w-full rounded border border-[#00ff41]/30 bg-black/60 px-3 py-1.5 font-mono text-[10px] tracking-[0.15em] text-[#00ff41] placeholder-[#00ff41]/30 outline-none focus:border-[#00ff41]/60 focus:shadow-[0_0_8px_rgba(0,255,65,0.15)]"
        />
        {searchInput && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#00ff41]/50 hover:text-[#00ff41] transition-colors"
          >
            X
          </button>
        )}
      </div>

      {/* Filter chips + sort toggle */}
      <div className="mb-2 flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={clearFilters}
          className={`rounded-full border px-2 py-0.5 font-mono text-[8px] tracking-[0.2em] transition ${
            activeFilters.size === 0
              ? "border-[#00ff41]/60 bg-[#00ff41]/15 text-[#00ff41] shadow-[0_0_6px_rgba(0,255,65,0.2)]"
              : "border-white/15 text-gray-500 hover:text-gray-300"
          }`}
        >
          ALL
        </button>
        {FILTER_CATEGORIES.map((cat) => {
          const isActive = activeFilters.has(cat);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggleFilter(cat)}
              className={`rounded-full border px-2 py-0.5 font-mono text-[8px] tracking-[0.2em] transition ${
                isActive ? filterCategoryActiveColors[cat] : `${filterCategoryColors[cat]} hover:bg-white/5`
              }`}
            >
              {cat}
            </button>
          );
        })}
        <div className="ml-auto">
          <button
            type="button"
            onClick={() => setSortNewestFirst((prev) => !prev)}
            className="rounded-full border border-white/15 px-2 py-0.5 font-mono text-[8px] tracking-[0.2em] text-gray-400 hover:text-gray-200 hover:border-white/30 transition"
            title={sortNewestFirst ? "Showing newest first" : "Showing oldest first"}
          >
            {sortNewestFirst ? "NEWEST" : "OLDEST"}
          </button>
        </div>
      </div>

      {/* Event list */}
      <VirtualEventList
        events={filteredEvents}
        simTime={simTime}
        search={debouncedSearch}
      />
    </div>
  );
}
