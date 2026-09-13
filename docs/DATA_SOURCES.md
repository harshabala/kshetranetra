# Data Sources & Licensing Audit

**Audit date:** 2026-09-13
**Scope:** External datasets referenced or ingested by KshetraNetra (seed bundles, runtime enrichment, map layers).

> This is an engineering inventory, not a legal opinion. The repository contains
> curated simulation approximations and runtime adapters; production operators
> still need to verify provider terms, attribution placement, and any commercial
> licensing before enabling an external source.

This document distinguishes what is **shipped in the repository** vs what is **fetched at runtime** into the operator's database. Redistribution rights apply only to bundled artifacts; runtime API data is stored per-deployment under each provider's terms.

## Summary

| Category | Count | Redistribution in repo |
|----------|-------|------------------------|
| Curated simulation seed (original / hand-authored) | ~90 JSON files | ✅ Yes (project-authored) |
| Runtime-only APIs (World Bank, ACLED, GDELT, news) | 5 adapters | N/A — not bundled |
| SIPRI- / IISS-inspired curated approximations | 2 Python seed modules | ⚠️ Approximations only; adapters **off by default** |
| Map / globe layers (CDN tiles, world-atlas) | 3 providers | N/A — fetched client-side |

**No raw ACLED, GDELT, World Bank, SIPRI CSV, or IISS export files are committed to this repository.**

---

## Source Registry

| Source | Used For | License | Redistribution OK? | Attribution | Notes |
|--------|----------|---------|------------------|-------------|-------|
| **KshetraNetra curated seed** | Countries, ORBAT, weapons, alliances, flashpoints, scenarios, infrastructure, doctrines, etc. (`backend/app/seed/*.json`, `backend/app/seed/data/countries.json`, mirrored `frontend/src/data/seed/*.json`) | Project-authored simulation data | ✅ Yes | "KshetraNetra simulation seed" | Hand-authored or synthesized for wargame/education. Figures are approximate, not authoritative intelligence. `source` field in DB: `seed_data`. |
| **World Bank Open Data API** | Country GDP, population, military expenditure (`backend/app/services/ingestion/world_bank.py`) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | ✅ Yes (with attribution) | "World Bank Open Data" + indicator URL | **Runtime only.** Fetched when `ENABLE_COUNTRY_METRICS_REFRESH=true`. Cached in PostgreSQL per deployment. |
| **ACLED** | Conflict-event context for world-state enrichment (`backend/app/services/ingestion/conflict_events.py`) | [ACLED Terms of Use](https://acleddata.com/terms-of-use/) — registration required; **no redistribution** of ACLED data | ❌ No (raw dataset) | "Armed Conflict Location & Event Data Project (ACLED)" | **Runtime API only, not stored in repo.** Requires operator API/proxy URL (`ACLED_BASE_URL`) and valid credentials. Cached rows in `conflict_events` are deployment-local. Event JSON in `geopolitical_events_2024_2025.json` cites ACLED as a *reference*, not a data dump. |
| **GDELT Project** | Conflict/news context alternative (`conflict_events.py`, default in `config.py`) | [GDELT Terms](https://www.gdeltproject.org/about.html) — open research use | ⚠️ Research use; verify for commercial deploy | "GDELT Project" | **Runtime API only, not stored in repo.** Default `CONFLICT_CONTEXT_SOURCE=gdelt` in app config; docker-compose may override to `acled`. |
| **SIPRI (inspired curated data)** | Arms-transfer style inventory rows (`backend/app/services/ingestion/sipri.py`) | [SIPRI Terms](https://www.sipri.org/terms-use) — database download restricted; **no republication of SIPRI datasets** | ❌ No (official SIPRI exports) | "Stockholm International Peace Research Institute (SIPRI)" when citing official figures | **Not a SIPRI database export.** Module contains hand-curated approximations inspired by public SIPRI summaries. Adapter disabled by default (`enable_sipri_refresh=false`). Enable only with separate SIPRI license if using live data. |
| **IISS (inspired curated data)** | Force-structure inventory rows (`backend/app/services/ingestion/iiss.py`) | [IISS Terms](https://www.iiss.org/terms-and-conditions) — **commercial / copyrighted** Military Balance | ❌ No | "International Institute for Strategic Studies (IISS)" when citing official figures | **Not an IISS export.** Hand-curated approximations inspired by public Military Balance summaries. Adapter disabled by default (`enable_iiss_refresh=false`). |
| **RSS feeds** | News context enrichment (`backend/app/services/ingestion/rss.py`, `news.py`) | Per-publisher feed terms | ⚠️ Depends on feed | Per-article source name + URL | **Runtime only** via `NEWS_RSS_FEEDS`. Headlines stored in DB per deployment; not bundled. |
| **NewsAPI** | News context enrichment (`news.py`) | [NewsAPI Terms](https://newsapi.org/terms) — API key required | ❌ No (content redistribution) | Publisher name from API payload | **Runtime only** via `NEWSAPI_KEY`. Disabled unless configured. |
| **CARTO Dark basemap** | Tactical map tiles (`frontend/src/components/TacticalMap.tsx`) | [CARTO Attribution](https://carto.com/attribution/) — © CARTO, © OpenStreetMap contributors | ✅ Tile display (not bulk download) | `© CARTO © OpenStreetMap` | **Runtime CDN tiles** (`basemaps.cartocdn.com`). Not stored in repo. |
| **Esri World Imagery** | Terrain/satellite map layer (`TacticalMap.tsx`) | [Esri Terms of Use](https://www.esri.com/en-us/legal/terms/full-master-agreement) | ⚠️ Display only; no scraping | Esri + contributor list | **Runtime CDN tiles** (`server.arcgisonline.com`). Not stored in repo. |
| **world-atlas / Natural Earth** | Globe country polygons (`frontend/src/components/Globe.tsx` → `unpkg.com/world-atlas@2`) | [ISC](https://github.com/topojson/world-atlas) + Natural Earth [public domain](https://www.naturalearthdata.com/about/terms-of-use/) | ✅ Yes | "Natural Earth / world-atlas" | **Runtime fetch** from unpkg CDN; not vendored in repo. |
| **PostGIS** | Spatial types for map annotations | PostgreSQL License | ✅ Yes | "PostGIS" | Database extension only; no third-party geodata bundled. |

---

## Shipped vs Runtime

### Shipped in repository (bundled)

| Path | Description |
|------|-------------|
| `backend/app/seed/` | ~90 JSON seed files + `data/countries.json` — curated simulation corpora |
| `backend/app/seed/data/countries.json` | ~15 major powers with approximate GDP, budgets, equipment |
| `backend/app/services/ingestion/sipri.py` → `_build_seed_data()` | Curated arms-transfer approximations (not SIPRI CSV) |
| `backend/app/services/ingestion/iiss.py` → `_build_seed_data()` | Curated force-structure approximations (not IISS export) |
| `frontend/src/data/seed/` | Frontend mirror/fallback of select seed JSON |

### Runtime only (not in repo)

| Mechanism | Storage after fetch |
|-----------|---------------------|
| World Bank API | `countries` metrics columns / ingestion logs |
| ACLED / GDELT proxy | `conflict_events` table |
| RSS / NewsAPI | `news_articles` table |
| Map tiles (CARTO, Esri) | Browser cache only |
| world-atlas TopoJSON | Browser fetch only |

---

## Compliance Actions Taken

1. **ACLED / GDELT** — No event datasets committed. Ingestion adapters fetch at runtime; operators must supply credentials/URLs and comply with provider terms.
2. **SIPRI / IISS** — No official database exports in repo. Python modules contain hand-authored approximations; enrichment schedulers skip these sources unless `ENABLE_SIPRI_REFRESH` / `ENABLE_IISS_REFRESH` are explicitly enabled.
3. **World Bank** — API-only enrichment; no World Bank JSON dumps in seed.
4. **News** — RSS/NewsAPI are opt-in runtime sources; no article archives in repo.
5. **Seed corpora** — All bundled JSON is project-authored simulation content. Third-party names in `sources` fields (e.g. BBC, Reuters, ACLED in `geopolitical_events_2024_2025.json`) are bibliographic references, not embedded third-party datasets.

---

## Operator Checklist

- [ ] Register for ACLED (or use GDELT) before enabling `ENABLE_CONFLICT_CONTEXT=true`.
- [ ] Obtain SIPRI/IISS commercial licenses before enabling live refresh or replacing curated data with official exports.
- [ ] Configure `NEWS_RSS_FEEDS` / `NEWSAPI_KEY` only if news enrichment is required.
- [ ] Display map attributions in production UI (CARTO/OSM, Esri) per provider terms.
- [ ] Review this document when adding new seed files or ingestion adapters.

---

## Related Documentation

- Enrichment configuration: [`docs/LLM_SETUP.md`](./LLM_SETUP.md) (World Bank + ACLED env vars)
- Map tile options: [`docs/SATELLITE_TILES.md`](./SATELLITE_TILES.md)
- Ingestion adapters: `backend/app/services/ingestion/`

**Questions:** support@kshetranetra.com
