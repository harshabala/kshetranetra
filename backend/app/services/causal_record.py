"""Causal record: which player decision led to which state changes (workstream 4).

The record is derived deterministically from the previous and the resolved
scene, so it contains only changes that are in the persisted state. The
after-action report is built from this record, not from a fresh summary.
"""

from __future__ import annotations

from app.schemas.wargame import (
    CausalDecision,
    CausalEffect,
    CausalEntry,
    Choice,
    GameStateSnapshot,
    Scene,
)
from app.services.grounding import new_losses_between
from app.services.outcome_engine import build_aar_summary

READINESS_NOTICE = 0.03


def build_causal_entry(
    *,
    prior_scene: Scene,
    scene: Scene,
    choice: Choice | None,
    freetext: str | None,
) -> CausalEntry:
    if choice is not None:
        decision = CausalDecision(
            kind="choice", text=choice.label, choice_id=choice.id,
            domain=str(choice.domain), risk=str(choice.risk),
        )
    else:
        decision = CausalDecision(kind="freetext", text=(freetext or "Orders issued").strip()[:240])

    effects: list[CausalEffect] = []
    weight = 0
    before, after = prior_scene.escalation_level, scene.escalation_level
    if before != after:
        word = "rose" if after > before else "fell"
        effects.append(CausalEffect(
            kind="escalation", before=before, after=after,
            text=f"Escalation {word} from {before} to {after}.",
        ))
        weight += 3 * abs(after - before)
    for side, status in scene.forces_status.items():
        prior = prior_scene.forces_status.get(side)
        if prior is None:
            continue
        delta = status.readiness - prior.readiness
        if abs(delta) >= READINESS_NOTICE:
            effects.append(CausalEffect(
                kind="readiness", side=side, before=round(prior.readiness, 2),
                after=round(status.readiness, 2),
                text=f"{side} readiness {'rose' if delta > 0 else 'fell'} from "
                     f"{prior.readiness:.2f} to {status.readiness:.2f}.",
            ))
            weight += 1
        lost = new_losses_between(prior.losses, status.losses)
        if lost:
            effects.append(CausalEffect(
                kind="losses", side=side, text=f"{side} losses: {', '.join(lost)}.",
            ))
            weight += 2 * len(lost)
    if scene.score_delta:
        effects.append(CausalEffect(
            kind="score", after=scene.score_delta,
            text=f"Score {'+' if scene.score_delta > 0 else ''}{scene.score_delta}.",
        ))
        weight += abs(scene.score_delta) // 2
    prior_regions = {h.region for h in prior_scene.map.highlights}
    for highlight in scene.map.highlights:
        if highlight.region not in prior_regions and highlight.intensity in ("high", "critical"):
            effects.append(CausalEffect(
                kind="flashpoint", text=f"New {highlight.intensity} flashpoint: {highlight.region}.",
            ))
            weight += 1
    if scene.outcome:
        effects.append(CausalEffect(kind="outcome", text=f"War ended: {scene.outcome}."))
        weight += 5
    reasons = [h.why for h in scene.map.highlights if h.why][:3]
    return CausalEntry(
        turn=scene.turn, decision=decision, effects=effects,
        stated_reasons=reasons, weight=weight,
    )


def append_causal_entry(state: GameStateSnapshot, entry: CausalEntry) -> GameStateSnapshot:
    return state.model_copy(update={"causal_record": [*state.causal_record, entry]})


def build_report_from_record(
    state: GameStateSnapshot, *, outcome: str, turn_count: int
) -> dict:
    """After-action report whose every line cites a recorded decision."""
    record = state.causal_record
    chain = [
        {
            "turn": e.turn,
            "decision": e.decision.text,
            "effects": [x.text for x in e.effects] or ["No recorded change in state."],
        }
        for e in record
    ]
    ranked = sorted(record, key=lambda e: (-e.weight, e.turn))[:3]
    turning_points = [
        {
            "turn": e.turn,
            "decision": e.decision.text,
            "because": e.stated_reasons[0] if e.stated_reasons else None,
            "effects": [x.text for x in e.effects],
        }
        for e in ranked
        if e.weight > 0
    ]
    headline = build_aar_summary(
        outcome=outcome,  # type: ignore[arg-type]
        cumulative_score=state.cumulative_score,
        turn_count=turn_count,
        decisive_factors=[
            f"Turn {t['turn']}: '{t['decision']}' - {t['effects'][0]}" for t in turning_points if t["effects"]
        ],
        player_side=state.player_side,
    )
    return {"headline": headline, "turning_points": turning_points, "chain": chain}
