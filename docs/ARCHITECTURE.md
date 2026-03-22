# KshetraNetra — Architecture

See `docs/superpowers/specs/2026-03-22-kshetranetra-design.md` for the full design spec.

## File Structure

See the implementation plan for the complete file tree.

## API Contracts

See Section 5.5 of the design spec for REST endpoints and WebSocket protocol.

## Key Decisions

1. LLM-first simulation — AI reasons about outcomes, math models added later
2. Provider-agnostic LLM via litellm — swap models without code changes
3. SCD Type 2 versioning — incremental data enrichment, no data loss
4. PostgreSQL only — PostGIS for geospatial, no Neo4j
5. globe.gl for 3D globe — plug-and-play, not custom WebGL
