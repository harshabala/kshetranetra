# KshetraNetra Changelog

## v4.0 - UX Polish & Map Engine Overhaul
*   **Added:** Heatmap overlay on technical map for rapid intensity assessment (40+ country centroids).
*   **Added:** Multi-scenario comparison framework allowing side-by-side branch analysis and algorithmic summaries.
*   **Added:** User onboarding guided tour with futuristic CRT scanlines and persistent local state.
*   **Improved:** Replaced fixed layout scaling with fully mobile-responsive Tailwind breakpoints across all 8 core views.
*   **Improved:** Integrated Terraink.app tactical tiles for highly detailed elevation data representation.
*   **Performance:** Massive reduction in runtime memory via Next.js Dynamic Imports on `TacticalMap` and `EventTimeline`.
*   **Performance:** Implemented virtual scrolling to handle 500+ simulation events without DOM lag.

## v3.0 - Data Persistence & Branching
*   **Added:** Scenario cloning and fork branching allowing historical deviation testing.
*   **Added:** Background enrichment scheduler integrating live World Bank and ACLED conflict data.
*   **Added:** Analytics dashboard featuring radial status charts, country rankings, and event distribution.
*   **Improved:** Transitioned map overlay heuristics into a static, backend-driven REST API for strict component separation.
*   **Improved:** Ctrl+K command palette added across all views for rapid global navigation.

## v2.0 - Multiplayer & Annotation
*   **Added:** Collaborative WebSockets for real-time tactical drawing (Polygons, Polylines, Circles).
*   **Added:** Scenario library quick-launch preset cards.
*   **Improved:** Completely overhauled the `Arsenal Database` to expand equipment specs for 8 major nations.
*   **Improved:** ReportLib-powered dark mode PDF export for scenario AARs (After Action Reports).

## v1.0 - The Core Engine
*   **Launched:** Provider-agnostic LLM simulation engine featuring the LiteLLM adapter.
*   **Launched:** 3D Globe.gl landing page with seamless zoom-to-Leaflet camera morphing.
*   **Launched:** SCD Type-2 Database allowing strictly versioned simulation replays.
