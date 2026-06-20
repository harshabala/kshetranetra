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
import AnalyticsStub from "@/components/AnalyticsStub";
import FirstRunWizard from "@/components/FirstRunWizard";
import "./globals.css";
import "@/styles/aar-print.css";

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

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "KshetraNetra — Geopolitical War Simulation",
    template: "%s · KshetraNetra",
  },
  description:
    "LLM-powered geopolitical war simulation platform. Command nations, run turn-based conflicts, and study the outcomes of geopolitical crises — powered by AI.",
  openGraph: {
    type: "website",
    siteName: "KshetraNetra",
    title: "KshetraNetra — Geopolitical War Simulation",
    description:
      "LLM-powered geopolitical war simulation platform. Command nations, run turn-based conflicts, and study the outcomes of geopolitical crises — powered by AI.",
    url: BASE_URL,
    images: [
      {
        url: "/icon.svg",
        width: 512,
        height: 512,
        alt: "KshetraNetra",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KshetraNetra — Geopolitical War Simulation",
    description:
      "LLM-powered geopolitical war simulation platform. Command nations, run turn-based conflicts, and study the outcomes of geopolitical crises — powered by AI.",
    images: ["/icon.svg"],
  },
  themeColor: "#ff7a17",
  manifest: "/manifest.webmanifest",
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
        <AnalyticsStub />
        <ToastRoot>
          <GlobalAlertBanner />
          <PushNotificationListener />
          <ThemeProvider>
            <ErrorBoundary label="APPLICATION">
              <AuthProvider>
                <FirstRunWizard />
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