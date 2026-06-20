# KshetraNetra Research Notes

## 1. Military Force Structure Data Sources (Alternatives to SIPRI/IISS)
While a single "open-source API" equivalent to JANES doesn't exist, several options are viable for feeding the `KshetraNetra` platform's initial database:
*   **IISS Military Balance+:** Though commercial, it is the primary alternative to Janes.
*   **SIPRI Databases:** Arms Transfers & Military Expenditure databases are open and downloadable (often CSV/Excel, which we can parse).
*   **ACLED (Armed Conflict Location & Event Data):** Offers real-time localized conflict data and event tracking with an explorer API for registered users.
*   **US DoD Data.gov:** Offers some datasets natively in JSON/CSV regarding bases and top-level aggregates.
*   **OSINT Communities / GitHub (Mil-OSS):** Various open-source parsing scripts exist to scrape Wikipedia military equipment lists or national MOD whitepapers.

## 2. 3D Military Equipment Models
For `.glb` / `.gltf` model integration with `globe.gl` and `three.js`:
*   **TurboSquid:** Has a dedicated "Free Military 3D Models" section filterable by format (.gltf / .glb) for tanks, jets, and vessels.
*   **Sketchfab:** Extremely robust "Weapons & Military" section. Many user-uploaded tanks/jets are CC-attribution free and natively downloadable in GLTF/GLB formats.
*   **CGTrader:** Offers free "Jet" and "Ship" 3D models filterable for AR/VR ready GLTF.
*   **RenderHub:** Good secondary source for low-poly vehicle GLBs.

## 3. Competitor Analysis: JANES vs Palantir Gotham vs Command PE
*   **JANES:** Primarily an intelligence *data provider*. It doesn't run simulations. It provides the ORBATS (Order of Battle) and equipment specs (125k+ data points) that *feed* simulations.
*   **Palantir Gotham:** An AI-ready operating system focusing on *data integration* and *live situational awareness*. Connects real-time drone/satellite feeds to generate AI decision courses. It is not a classic physics-wargame but a live battlefield manager.
*   **Command PE (CMANO):** The closest direct competitor to KshetraNetra's simulation aspect. It is a highly detailed, physics-based operational warfighting simulation used by NATO. It features massive built-in DBs (11,000+ platforms) and real Monte Carlo analysis.

*KshetraNetra Positioning:* We sit between Command PE and Palantir — offering wargaming and simulation (like CMANO) but with modern, web-first, AI-driven scenario generation (like Gotham's analytical interfaces).

## 4. Map Tile Providers Pricing (Tactical Terrain)
*   **Mapbox:** Best ecosystem. "Tileset processing" is a one-time charge by MB/compute units, and hosting is recurring. Standard APIs have a generous free tier (e.g., 50k map loads/month), but heavy 3D terrain processing across global scopes scales cost quickly.
*   **Maptiler:** Highly competitive for 3D Cesium/Quantized mesh terrain. Free tier available. Flex plan starts at $25/mo. Excellent on-premise offering ($2.5k/yr) which is critical for air-gapped military deployments.
*   **Stamen (via Stadia Maps):** Iconic tactical/terrain styles. Free for <200k tiles/mo. Paid starts at $20/month.
*   **Thunderforest:** Great topographic/landscape contours. Free <150k tiles/mo. Paid starts at $125/mo for 1.5M.

*Recommendation:* **MapTiler** is the strongest candidate for defense applications due to its robust on-premise offering and out-of-the-box 3D quantized mesh terrain API, which plays perfectly with volumetric simulation needs.
