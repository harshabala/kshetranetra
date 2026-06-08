import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import ErrorBoundary from "@/components/ErrorBoundary";
import ThemeProvider, { ThemeScript } from "@/components/ThemeProvider";
import ToastRoot from "@/components/ToastRoot";
import CommandPalette from "@/components/CommandPalette";
import KeyboardHints from "@/components/KeyboardHints";
import GlobalAlertBanner from "@/components/GlobalAlertBanner";
import { PushNotificationListener } from "@/hooks/usePushNotifications";
import LayoutShell from "@/components/LayoutShell";
import { AuthProvider } from "@/hooks/useAuth";
import SessionLogger from "@/components/SessionLogger";
import NavigationLogger from "@/components/NavigationLogger";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KshetraNetra — Geopolitical War Simulation",
  description: "LLM-powered geopolitical war simulation platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <ThemeScript />
      </head>
      <body className="bg-canvas text-ink antialiased overflow-x-hidden font-sans font-normal">
        <SessionLogger />
        <NavigationLogger />
        <ToastRoot>
          <GlobalAlertBanner />
          <PushNotificationListener />
          <ThemeProvider>
            <ErrorBoundary label="APPLICATION">
              <AuthProvider>
                <LayoutShell>{children}</LayoutShell>
              </AuthProvider>
              <CommandPalette />
              <KeyboardHints />
            </ErrorBoundary>
          </ThemeProvider>
        </ToastRoot>
      </body>
    </html>
  );
}