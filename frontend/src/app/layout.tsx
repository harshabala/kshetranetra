import type { Metadata } from "next";
import type { ReactNode } from "react";
import ToastRoot from "@/components/ToastRoot";
import CommandPalette from "@/components/CommandPalette";
import KeyboardHints from "@/components/KeyboardHints";
import "./globals.css";

export const metadata: Metadata = {
  title: "KshetraNetra — Geopolitical War Simulation",
  description: "LLM-powered geopolitical war simulation platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-kn-bg text-gray-200 font-sans antialiased overflow-x-hidden">
        <ToastRoot>{children}</ToastRoot>
        <CommandPalette />
        <KeyboardHints />
      </body>
    </html>
  );
}
