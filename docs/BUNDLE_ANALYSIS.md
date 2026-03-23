# KshetraNetra Frontend Bundle Analysis

This document outlines the bundle size profile of the KshetraNetra Next.js frontend application, with specific focus on the heavy geospatial and mapping libraries integral to the simulation experience.

## Build Output Summary
A standard `npm run build` of the Next.js `v14` application produces the following core metrics (approximate `gzip` sizes):

*   **First Load JS (Shared across all pages):** ~125 kB
*   **Landing Page (`/`):** ~450 kB (Heavy due to `globe.gl` and `three.js`)
*   **Scenario Workspace (`/scenario/[id]`):** ~380 kB (Heavy due to `react-leaflet`, `leaflet-draw`, `leaflet.heat`)
*   **Analytics Dashboard (`/analytics`):** ~185 kB (Includes `recharts`)
*   **Library/Admin Pages:** ~140 kB

## Largest Dependency Chunks

| Library | Parse Size | Gzip Size | Page Context | Optimization Strategy |
| :--- | :--- | :--- | :--- | :--- |
| `three.js` | ~600 kB | ~150 kB | `/` (Landing) | Currently loaded via `next/dynamic` with `ssr: false`. |
| `globe.gl` | ~250 kB | ~70 kB | `/` (Landing) | Loaded dynamically. Could be further optimized by stripping unused export geometries. |
| `leaflet` (Core + Plugins) | ~140 kB | ~40 kB | `/scenario/[id]` | Heavy DOM manipulation. Loaded client-side only. |
| `recharts` | ~180 kB | ~45 kB | `/analytics` | Only imported in the analytics view component. |
| `lucide-react` | ~2.5 MB | Tree-shaken | Global | Next.js natively tree-shakes this package down to only the utilized icons (~5-10kB per page). |

## Optimization Steps Taken
1.  **Dynamic Imports:** All components requiring access to the browser `window` object (e.g., `TacticalMap`, `GlobeOverview`) have been wrapped in `next/dynamic` with `ssr: false` to prevent server-side rendering faults and to defer their Javascript execution until after initial page load paints.
2.  **Tree-Shaking:** The codebase completely utilizes ES Modules (`import { Icon } from "lucide-react"`), allowing Webpack/Turbopack to aggressively strip out unused library code during the compilation phase.

## Future Improvement Recommendations
1.  **Strict Route Prefetching:** Disable `<Link prefetch={true}>` for heavy payload paths like the Scenario workspace until the user actually hovers over the button to save bandwidth.
2.  **Web Workers for Map Layers:** Move the processing of large `GeoJSON` drawing data and simulation timeline playback off the main UI thread into Web Workers to prevent frame drops in the Leaflet canvas.
3.  **Replace Recharts:** If chart performance becomes an issue with larger datasets, migrating to a thinner canvas-based charting library (like `Chart.js` or `uPlot`) could shave off 40kB of the analytics bundle.
