import type { Metadata } from "next";
import type { ReactNode } from "react";
import ErrorBoundary from "@/components/ErrorBoundary";
import ThemeProvider, { ThemeScript } from "@/components/ThemeProvider";
import ToastRoot from "@/components/ToastRoot";
import CommandPalette from "@/components/CommandPalette";
import KeyboardHints from "@/components/KeyboardHints";
import GlobalAlertBanner from "@/components/GlobalAlertBanner";
import { PushNotificationListener } from "@/hooks/usePushNotifications";
import LayoutShell from "@/components/LayoutShell";
import SessionLogger from "@/components/SessionLogger";
import "./globals.css";

export const metadata: Metadata = {
  title: "KshetraNetra — Geopolitical War Simulation",
  description: "LLM-powered geopolitical war simulation platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <link
          href="https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=IBM+Plex+Mono:wght@400;500;700&family=Barlow+Condensed:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <ThemeScript />
      </head>
      <body className="bg-kn-bg text-kn-text antialiased overflow-x-hidden">
        <SessionLogger />
        <ToastRoot>
          <GlobalAlertBanner />
          <PushNotificationListener />
          <ThemeProvider>
            <ErrorBoundary label="APPLICATION">
              <LayoutShell>{children}</LayoutShell>
              <CommandPalette />
              <KeyboardHints />
            </ErrorBoundary>
          </ThemeProvider>
        </ToastRoot>
      </body>
    </html>
  );
}
