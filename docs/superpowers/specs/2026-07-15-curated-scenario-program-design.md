# Curated Scenario Program Design

## Decision

KshetraNetra will launch and evolve as a curated-scenario product. Free-text
simulation is deferred. A scenario must be backed by a reusable `ScenarioPack`
and may not claim expertise that its authored sources and rules do not support.

## Product boundary

The primary experience is: choose a curated crisis, choose a side, select a
cited trigger, play a turn-based conflict, understand the escalation and
adjudication, then receive a cited after-action debrief. India--China with
Pakistan as a third actor is the first pack, not a special-case engine path.

Initial scale-out packs are India--Pakistan, China--Taiwan with the United
States, South China Sea, Iran--Israel, and Russia--NATO. A pack may only be
published after its content, source provenance, and simulation tests pass.

## Architecture

`ScenarioPack` is a versioned data contract consumed by one shared game
engine. It declares actors, theaters, permitted domains, objectives, flashpoint
dossiers, trigger cards, causal rules, escalation overlay, capability limits,
visual style, and cited sources with confidence. The engine resolves only data
from the selected pack plus global rules; it must not contain actor- or
scenario-specific branches.

The knowledge layer is PostgreSQL/JSONB with optional pgvector retrieval. It
contains typed entities, typed edges, causal rules, and fresh intelligence
reports. Existing JSON seed data remains the source fixture and is loaded
idempotently into the knowledge layer. Every agent-visible fact has a stable
citation key and confidence label.

The turn pipeline is deterministic where it must be: retrieve pack context,
generate or select a cited trigger, run a Red commander cell, calculate ladder
and adjudication mechanics, run a White narrative/adjudication cell, validate
the scene, persist replay metadata, and expose an Analyst debrief at game end.
LLM output cannot bypass schema, escalation, nuclear-gate, capability, or
outcome validation.

## Delivery tracks

1. **Production readiness:** eliminate remaining framework security debt;
   validate deployment configuration, backups/restores, Redis authentication,
   CSP, monitoring, staging load tests, and live five-turn E2E coverage.
2. **Scenario-pack platform:** schema/migrations, loader, registry, retrieval,
   escalation engine, generic trigger interface, authoring validation, and
   contract tests.
3. **Premium vertical slice:** India--China/India--Pakistan pack, Red/White/
   Analyst cells, cited triggers, 16-rung ladder, deterministic adjudication,
   and learning-focused AAR.
4. **Scale-out:** add validated curated packs and shared visualization/live
   intelligence improvements without scenario-specific engine forks.

## Safety, operations, and quality gates

Each pack requires source provenance, confidence labels, fictional-education
framing, policy-safe visualization prompts, and deterministic replay metadata.
Unsupported actions and invalid state transitions are rejected with an
explanation rather than invented. Production changes are configuration-gated
and must pass unit, schema-contract, accessibility, E2E, security, and staging
load verification. Human operational checks remain required for DNS/email,
secrets, backup restore, and production provider credentials.

## Non-goals for this program phase

- Free-text/custom scenario launch support.
- A graph database or scenario-specific engine forks.
- Pretending live intelligence is authoritative when sources are stale or thin.
- Full platform/weapon micro-simulation.

## Acceptance criteria

- A new curated pack can be added through the pack schema and authored data,
  without changing engine control flow.
- The India--China pack supports cited trigger selection, legal ladder movement,
  Red/White turns, bounded adjudication, nuclear-gate enforcement, a cited AAR,
  and replay branching.
- Existing Errant Missile sessions remain playable and replayable.
- Release readiness checks are automated where possible and documented where
  human production access is required.
