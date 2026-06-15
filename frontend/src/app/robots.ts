import type { MetadataRoute } from "next";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/codex", "/legal/terms", "/legal/privacy"],
        disallow: [
          "/api/",
          "/admin/",
          "/play",
          "/play/",
          "/settings",
          "/settings/",
          "/my-wars",
          "/my-wars/",
          "/dashboard",
          "/dashboard/",
          "/wargames",
          "/wargames/",
          "/scenario",
          "/scenario/",
          "/scenarios",
          "/scenarios/",
          "/war-room",
          "/war-room/",
          "/aar",
          "/aar/",
          "/analytics",
          "/analytics/",
          "/onboarding",
          "/onboarding/",
          "/register",
          "/login",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
