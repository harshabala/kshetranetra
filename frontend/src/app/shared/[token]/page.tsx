import type { Metadata } from "next";
import SharedBriefingClient from "./SharedBriefingClient";
import type { SharedBriefing } from "@/lib/types";

interface Props {
  params: Promise<{ token: string }>;
}

async function fetchBriefingForMeta(token: string): Promise<SharedBriefing | null> {
  try {
    const backendUrl =
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.BACKEND_URL ||
      "http://localhost:8000";
    const res = await fetch(`${backendUrl}/api/shared/${token}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return (await res.json()) as SharedBriefing;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const ogImage = `${SITE_URL}/icon.svg`;

  const briefing = await fetchBriefingForMeta(token);

  const title = briefing
    ? `After-Action Report — ${briefing.scenario_prompt.slice(0, 80).trim()}`
    : "After-Action Report · KshetraNetra";

  const description = briefing
    ? `Scenario: ${briefing.scenario_prompt.slice(0, 120).trim()} | Status: ${briefing.scenario_status.toUpperCase()} | Run #${briefing.run_number}`
    : "A classified geopolitical war simulation briefing — powered by KshetraNetra.";

  const pageUrl = `${SITE_URL}/shared/${token}`;

  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: "KshetraNetra",
      title,
      description,
      url: pageUrl,
      images: [
        {
          url: ogImage,
          width: 512,
          height: 512,
          alt: "KshetraNetra — Geopolitical War Simulation",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default function SharedBriefingPage() {
  return <SharedBriefingClient />;
}
