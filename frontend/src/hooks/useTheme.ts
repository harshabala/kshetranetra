"use client";

import { useEffect } from "react";

/** Dark-canvas only — see frontend/DESIGN.md */
export type Theme = "dark";

const STORAGE_KEY = "kn_theme";

function applyDarkTheme() {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", "dark");
}

export function useTheme() {
  useEffect(() => {
    applyDarkTheme();
    try {
      localStorage.setItem(STORAGE_KEY, "dark");
    } catch {
      // localStorage unavailable
    }
  }, []);

  return { theme: "dark" as const };
}