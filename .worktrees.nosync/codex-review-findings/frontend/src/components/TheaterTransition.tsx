"use client";

import { useEffect, useState } from "react";

export default function TheaterTransition({ label }: { label: string }) {
  const [phase, setPhase] = useState<"visible" | "fading" | "done">("visible");

  useEffect(() => {
    // Brief visible phase with scan lines, then fade out
    const fadeTimer = window.setTimeout(() => setPhase("fading"), 300);
    const doneTimer = window.setTimeout(() => setPhase("done"), 1300);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-30 overflow-hidden transition-opacity duration-1000 ease-in-out ${
        phase === "fading" ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Dark backdrop with scan-line feel */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(72,175,255,0.08),rgba(6,8,18,0.92)_55%,rgba(4,6,13,0.98)_100%)]" />

      {/* Horizontal scan line sweep */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute left-0 right-0 h-px bg-kn-info/40 animate-[scanSweep_1s_ease-in-out_forwards]" />
      </div>

      {/* Reticle */}
      <div className="absolute left-1/2 top-1/2 flex h-[14rem] w-[14rem] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-kn-info/20 bg-black/10">
        <div className="hud-reticle h-[9rem] w-[9rem] animate-kn-pulse">
          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-kn-highlight/40 to-transparent" />
          <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-kn-highlight/40 to-transparent" />
        </div>
      </div>

      {/* Label */}
      <div className="absolute bottom-12 left-1/2 w-[min(90vw,30rem)] -translate-x-1/2 text-center">
        <p className="hud-kicker text-kn-info">Theater Transition</p>
        <p className="mt-3 text-xl font-semibold tracking-[0.16em] text-white">{label}</p>
      </div>
    </div>
  );
}
