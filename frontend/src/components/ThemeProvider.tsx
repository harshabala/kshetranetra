"use client";

import { type ReactNode } from "react";
import { useTheme } from "@/hooks/useTheme";

/** Inline script to prevent FOUC — dark canvas only per DESIGN.md */
export function ThemeScript() {
  const script = `
(function(){
  try {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('kn_theme', 'dark');
  } catch(e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  useTheme();

  return <>{children}</>;
}