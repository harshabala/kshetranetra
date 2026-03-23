"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { createScenario, downloadPdfReport, shareRun } from "@/lib/api";

/* ------------------------------------------------------------------ */
/*  Command definitions                                                */
/* ------------------------------------------------------------------ */

type CommandCategory = "Navigation" | "Quick Launch" | "Actions";

interface Command {
  id: string;
  label: string;
  icon: string;
  category: CommandCategory;
  shortcut?: string;
  /** If true the command only shows when the user is on /scenario/[id] */
  scenarioOnly?: boolean;
  action: (ctx: CommandContext) => void | Promise<void>;
}

interface CommandContext {
  router: ReturnType<typeof useRouter>;
  pathname: string;
  close: () => void;
}

/** Extract the scenario id from the current pathname (if any). */
function scenarioIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/scenario\/([^/]+)/);
  return match ? match[1] : null;
}

const COMMANDS: Command[] = [
  // ── Navigation ──────────────────────────────────────────────────
  {
    id: "nav-home",
    label: "New Scenario",
    icon: "\u{1F30D}", // 🌍
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/");
      close();
    },
  },
  {
    id: "nav-library",
    label: "Scenario Library",
    icon: "\u{1F4C2}", // 📂
    category: "Navigation",
    shortcut: "",
    action: ({ router, close }) => {
      router.push("/scenarios");
      close();
    },
  },
  {
    id: "nav-analytics",
    label: "Analytics Dashboard",
    icon: "\u{1F4CA}", // 📊
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/analytics");
      close();
    },
  },
  {
    id: "nav-compare",
    label: "Compare Scenarios",
    icon: "\u2696\uFE0F", // ⚖️
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/compare");
      close();
    },
  },
  {
    id: "nav-templates",
    label: "Scenario Templates",
    icon: "\uD83D\uDCC4", // 📄
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/templates");
      close();
    },
  },
  {
    id: "nav-arsenal",
    label: "Arsenal Database",
    icon: "\uD83C\uDF96\uFE0F", // 🎖️
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/inventory");
      close();
    },
  },
  {
    id: "nav-orbat",
    label: "Order of Battle",
    icon: "\u2694\uFE0F", // ⚔️
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/orbat");
      close();
    },
  },
  {
    id: "nav-alliances",
    label: "Alliance Network",
    icon: "\uD83C\uDF10", // 🌐
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/alliances");
      close();
    },
  },
  {
    id: "nav-settings",
    label: "Settings",
    icon: "\u2699\uFE0F", // ⚙️
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/settings");
      close();
    },
  },
  {
    id: "nav-admin",
    label: "Admin Console",
    icon: "\uD83D\uDD27", // 🔧
    category: "Navigation",
    action: ({ router, close }) => {
      router.push("/admin");
      close();
    },
  },

  // ── Quick Launch ────────────────────────────────────────────────
  {
    id: "ql-india-china",
    label: "Quick Launch: India vs China",
    icon: "\u{1F680}", // 🚀
    category: "Quick Launch",
    action: async ({ router, close }) => {
      close();
      const res = await createScenario(
        "Simulate a military escalation between India and China along the Line of Actual Control in Ladakh, including air force deployments and naval positioning in the Indian Ocean",
      );
      router.push(`/scenario/${res.id}`);
    },
  },
  {
    id: "ql-nato-russia",
    label: "Quick Launch: NATO vs Russia",
    icon: "\u{1F680}",
    category: "Quick Launch",
    action: async ({ router, close }) => {
      close();
      const res = await createScenario(
        "Simulate a NATO-Russia escalation originating from the Ukraine conflict, with Russian strikes on NATO logistics in Poland triggering Article 5 collective defense and Baltic theater mobilization",
      );
      router.push(`/scenario/${res.id}`);
    },
  },
  {
    id: "ql-south-china-sea",
    label: "Quick Launch: South China Sea",
    icon: "\u{1F680}",
    category: "Quick Launch",
    action: async ({ router, close }) => {
      close();
      const res = await createScenario(
        "Simulate a South China Sea standoff where China enforces territorial claims around the Spratly Islands, Philippines invokes mutual defense treaty with the US, and ASEAN naval patrols escalate tensions",
      );
      router.push(`/scenario/${res.id}`);
    },
  },

  // ── Actions ─────────────────────────────────────────────────────
  {
    id: "act-export",
    label: "Export Report",
    icon: "\u{1F4C4}", // 📄
    category: "Actions",
    scenarioOnly: true,
    action: async ({ pathname, close }) => {
      const id = scenarioIdFromPath(pathname);
      if (!id) return;
      close();
      try {
        await downloadPdfReport(id);
      } catch {
        /* toast could go here */
      }
    },
  },
  {
    id: "act-share",
    label: "Share Briefing",
    icon: "\u{1F517}", // 🔗
    category: "Actions",
    scenarioOnly: true,
    action: async ({ pathname, close }) => {
      const id = scenarioIdFromPath(pathname);
      if (!id) return;
      close();
      try {
        const { share_url } = await shareRun(id);
        await navigator.clipboard.writeText(share_url);
      } catch {
        /* toast could go here */
      }
    },
  },
  {
    id: "act-darkmode",
    label: "Toggle Dark Mode",
    icon: "\u{1F319}", // 🌙
    category: "Actions",
    action: ({ close }) => {
      // placeholder / no-op
      close();
    },
  },
];

const CATEGORY_ORDER: CommandCategory[] = ["Navigation", "Quick Launch", "Actions"];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const router = useRouter();
  const pathname = usePathname();

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  }, []);

  // ── Keyboard shortcut (Ctrl/Cmd + K) ───────────────────────────
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
        if (!open) {
          setQuery("");
          setActiveIndex(0);
        }
      }
      if (e.key === "Escape" && open) {
        e.preventDefault();
        close();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  // Auto-focus input when opened
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // ── Filtered & grouped commands ─────────────────────────────────
  const onScenarioPage = scenarioIdFromPath(pathname) !== null;

  const filtered = useMemo(() => {
    const lq = query.toLowerCase();
    return COMMANDS.filter((cmd) => {
      if (cmd.scenarioOnly && !onScenarioPage) return false;
      if (lq && !cmd.label.toLowerCase().includes(lq)) return false;
      return true;
    });
  }, [query, onScenarioPage]);

  const grouped = useMemo(() => {
    const map = new Map<CommandCategory, Command[]>();
    for (const cat of CATEGORY_ORDER) {
      const items = filtered.filter((c) => c.category === cat);
      if (items.length > 0) map.set(cat, items);
    }
    return map;
  }, [filtered]);

  // Flat list for keyboard navigation
  const flatList = useMemo(() => {
    const out: Command[] = [];
    for (const cat of CATEGORY_ORDER) {
      const items = grouped.get(cat);
      if (items) out.push(...items);
    }
    return out;
  }, [grouped]);

  // Clamp active index when list shrinks
  useEffect(() => {
    setActiveIndex((prev) => Math.min(prev, Math.max(flatList.length - 1, 0)));
  }, [flatList.length]);

  // Scroll active item into view
  useEffect(() => {
    if (!listRef.current) return;
    const active = listRef.current.querySelector("[data-active='true']");
    active?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  // ── Execute a command ───────────────────────────────────────────
  const execute = useCallback(
    (cmd: Command) => {
      cmd.action({ router, pathname, close });
    },
    [router, pathname, close],
  );

  // ── Keyboard nav inside the palette ─────────────────────────────
  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flatList.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flatList.length) % flatList.length);
    } else if (e.key === "Enter" && flatList[activeIndex]) {
      e.preventDefault();
      execute(flatList[activeIndex]);
    }
  }

  // ── Click outside ───────────────────────────────────────────────
  function handleOverlayClick(e: React.MouseEvent) {
    if (e.target === overlayRef.current) close();
  }

  if (!open) return null;

  let runningIdx = -1;

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[9999] flex items-start justify-center pt-[18vh] animate-palette-overlay"
      style={{ background: "rgba(4, 6, 13, 0.82)", backdropFilter: "blur(6px)" }}
    >
      <div
        className="w-full max-w-lg animate-palette-enter"
        style={{
          border: "1px solid rgba(72, 175, 255, 0.22)",
          borderRadius: 16,
          background: "linear-gradient(180deg, rgba(14,20,38,0.96), rgba(8,12,24,0.98))",
          boxShadow: "0 0 40px rgba(72,175,255,0.08), 0 24px 80px rgba(0,0,0,0.6)",
        }}
      >
        {/* ── Search input ─────────────────────────────────────── */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <span className="text-kn-info/60 text-sm font-mono">{">"}</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Type a command..."
            className="flex-1 bg-transparent text-sm font-mono text-gray-100 placeholder:text-gray-600 outline-none tracking-wide"
          />
          <kbd className="rounded border border-gray-700 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-gray-500">
            ESC
          </kbd>
        </div>

        {/* ── Results ──────────────────────────────────────────── */}
        <div ref={listRef} className="max-h-[340px] overflow-y-auto py-2 scroll-smooth">
          {flatList.length === 0 && (
            <div className="px-4 py-8 text-center text-sm font-mono text-gray-600 tracking-wider">
              No results
            </div>
          )}

          {CATEGORY_ORDER.map((cat) => {
            const items = grouped.get(cat);
            if (!items) return null;
            return (
              <div key={cat}>
                <div className="px-4 pt-3 pb-1">
                  <span className="hud-kicker text-gray-500">{cat}</span>
                </div>
                {items.map((cmd) => {
                  runningIdx++;
                  const isActive = runningIdx === activeIndex;
                  const idx = runningIdx; // capture for closure
                  return (
                    <button
                      key={cmd.id}
                      data-active={isActive}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => execute(cmd)}
                      className={`flex w-full items-center gap-3 px-4 py-2 text-left text-sm transition-colors ${
                        isActive
                          ? "bg-kn-info/10 text-gray-100"
                          : "text-gray-400 hover:bg-white/[0.03]"
                      }`}
                    >
                      <span className="text-base w-6 text-center shrink-0">{cmd.icon}</span>
                      <span className="flex-1 font-mono tracking-wide">{cmd.label}</span>
                      {cmd.shortcut && (
                        <kbd className="rounded border border-gray-700 bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-gray-500">
                          {cmd.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* ── Footer hint ──────────────────────────────────────── */}
        <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 text-[10px] font-mono text-gray-600 tracking-wider">
          <span>
            <kbd className="mr-1 rounded border border-gray-700 bg-black/30 px-1 py-0.5">&uarr;&darr;</kbd>
            navigate
            <kbd className="mx-1 rounded border border-gray-700 bg-black/30 px-1 py-0.5">&crarr;</kbd>
            select
          </span>
          <span>
            <kbd className="rounded border border-gray-700 bg-black/30 px-1 py-0.5">{"\u2318"}K</kbd>{" "}
            command palette
          </span>
        </div>
      </div>
    </div>
  );
}
