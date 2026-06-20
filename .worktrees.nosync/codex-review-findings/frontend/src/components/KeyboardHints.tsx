"use client";

import { useEffect, useState } from "react";

export default function KeyboardHints() {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 4000);
    const hideTimer = setTimeout(() => setVisible(false), 5000);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed bottom-5 right-5 z-[9998] font-mono text-[11px] tracking-wider text-kn-friendly/50 transition-opacity duration-1000 ${
        fading ? "opacity-0" : "opacity-100"
      }`}
    >
      <kbd className="mr-1.5 rounded border border-kn-friendly/20 bg-black/40 px-1.5 py-0.5 text-kn-friendly/60">
        {"\u2318"}K
      </kbd>
      Command Palette
    </div>
  );
}
