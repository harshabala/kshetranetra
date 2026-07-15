"""Domain mechanics, nuclear gating, and outcome hooks for turn resolution."""

from __future__ import annotations

import re

from sqlalchemy.orm import Session

from app.schemas.wargame import Choice, GameStateSnapshot, HiddenObjective, Scene
from app.services.nuclear_adjudicator import (
    adjudicate_strike,
    freetext_implies_nuclear_release,
    is_nuclear_choice,
    nuclear_gate_reached,
)
from app.services.escalation_engine import (
    allowed_domains_for_level,
    ladder_for_scenario,
    nuclear_threshold_for,
    validate_ladder_movement,
)
from app.services.outcome_engine import evaluate_forced_outcome
from app.services.scenario_pack_runtime import pack_constraints
from app.services.wargame_events import apply_turn_extras


def filter_nuclear_choices(scene: Scene, *, scenario_config: dict | None = None) -> Scene:
    """Hide nuclear courses of action until escalation unlocks them."""
    threshold = nuclear_threshold_for(ladder_for_scenario(scenario_config))
    if nuclear_gate_reached(scene.escalation_level, threshold=threshold):
        return scene
    filtered = [c for c in scene.choices if not is_nuclear_choice(str(c.domain))]
    return scene.model_copy(update={"choices": filtered})


def apply_post_llm_mechanics(scene: Scene, state: GameStateSnapshot) -> Scene:
    """Normalize scene after LLM enrichment (choice gating, etc.)."""
    scene = filter_nuclear_choices(scene, scenario_config=state.scenario_config)
    constraints = pack_constraints(state.scenario_config)
    if constraints is None:
        return scene
    permitted_domains = {str(domain).strip().lower() for domain in constraints["permitted_domains"]}
    rung_domains = allowed_domains_for_level(
        scene.escalation_level,
        ladder_for_scenario(state.scenario_config),
    )
    allowed_domains = permitted_domains if rung_domains is None else permitted_domains & rung_domains

    def supported(choice: Choice) -> bool:
        if str(choice.domain).strip().lower() not in allowed_domains:
            return False
        content = f"{choice.label}\n{choice.description}".casefold()
        return not any(
            term.casefold() in content
            for limit in constraints["capability_limits"]
            for term in limit["prohibited_terms"]
        )

    active_domains = [domain for domain in scene.active_domains if str(domain).strip().lower() in allowed_domains]
    fallback_domain = next(
        (
            domain
            for domain in constraints["permitted_domains"]
            if str(domain).strip().lower() in allowed_domains
        ),
        None,
    )
    if fallback_domain is None:
        raise ValueError("Curated scenario ladder does not allow any permitted domain at this escalation level")
    return scene.model_copy(update={
        "active_domains": active_domains or [fallback_domain],
        "choices": [choice for choice in scene.choices if supported(choice)],
    })


_ORDER_DOMAIN_PATTERNS: dict[str, tuple[str, ...]] = {
    "air": (r"\bair\s*strike\b", r"\bairstrike\b", r"\baircraft\b", r"\bfighters?\b", r"\bbombers?\b", r"\bsorties?\b", r"\bairspace\b", r"\bdrones?\b", r"\baviation\b"),
    "cyber": (r"\bcyber\b", r"\bmalware\b", r"\bhack(?:ing)?\b", r"\bnetwork attack\b"),
    "diplomacy": (r"\bdiplomat(?:ic)?\b", r"\bhotline\b", r"\bnegotia(?:te|tion)\b", r"\bprotest\b", r"\bdialogue\b", r"\btalks?\b", r"\benvoy\b"),
    "economic": (r"\bsanctions?\b", r"\btariffs?\b", r"\btrade\b", r"\bembargo\b", r"\beconomic\b", r"\bfinancial\b"),
    "land": (r"\bground\b", r"\bborder\b", r"\bpatrols?\b", r"\btroops?\b", r"\bsoldiers?\b", r"\bartillery\b", r"\barmou?r\b", r"\binfantry\b", r"\breinforce\b"),
    "nuclear": (r"\bnuclear\b", r"\bnukes?\b", r"\bwmds?\b", r"\bicbm\b", r"\batomic\b"),
    # Naval action is never a permitted domain in the initial land-focused pack,
    # but identifying it keeps it from being treated as an ambiguous order.
    "naval": (r"\bnaval\b", r"\bnavy\b", r"\bcarrier\b", r"\bsubmarines?\b", r"\bblockade\b"),
}


def _detect_order_domains(freetext: str) -> set[str]:
    """Return only explicit, high-confidence operational domains in an order."""
    content = freetext.casefold()
    return {
        domain
        for domain, patterns in _ORDER_DOMAIN_PATTERNS.items()
        if any(re.search(pattern, content) for pattern in patterns)
    }


def validate_player_order_constraints(
    freetext: str,
    scenario_config: dict,
    *,
    escalation_level: int | None = None,
) -> None:
    """Reject unsupported curated orders before they are sent to the model."""
    constraints = pack_constraints(scenario_config)
    if constraints is None:
        return
    content = freetext.casefold()
    for limit in constraints["capability_limits"]:
        if any(term.casefold() in content for term in limit["prohibited_terms"]):
            raise ValueError(
                "This order is not supported by this curated scenario: "
                f"{limit['description']}"
            )

    # v1 and non-curated sessions have no authored per-rung domain boundary.
    # Preserve their free-text behavior exactly. Curated packs are deliberately
    # conservative: an order must state a recognizable domain before it may be
    # handed to the resolver, so the LLM cannot smuggle an out-of-rung action
    # through ambiguous prose.
    if escalation_level is None:
        return
    rung_domains = allowed_domains_for_level(
        escalation_level,
        ladder_for_scenario(scenario_config),
    )
    if rung_domains is None:
        return
    domains = _detect_order_domains(freetext)
    if not domains:
        raise ValueError(
            "This curated order cannot be assigned to an allowed domain at the current escalation rung. "
            "Use an explicit allowed-domain action."
        )
    unsupported = domains - rung_domains
    if unsupported:
        rendered = ", ".join(sorted(unsupported))
        raise ValueError(
            f"This order uses {rendered} action(s), which are not allowed at escalation rung "
            f"{escalation_level}."
        )


def process_player_decision(
    db: Session,
    *,
    scene: Scene,
    prior_scene: Scene,
    choice: Choice | None,
    state: GameStateSnapshot,
    nuclear_release_confirmed: bool = False,
    freetext: str | None = None,
) -> tuple[Scene, GameStateSnapshot, bool]:
    """
    Apply domain mechanics for the resolved turn.
    Returns (updated_scene, updated_state, mad_detected).
    """
    mad_detected = False
    history = list(state.escalation_history or [])
    if not history or history[-1] != prior_scene.escalation_level:
        history.append(prior_scene.escalation_level)
    ladder = ladder_for_scenario(state.scenario_config)
    # This is deliberately after LLM generation: the model may narrate a move,
    # but authored pack rules remain the authority on whether it can happen.
    validate_ladder_movement(prior_scene.escalation_level, scene.escalation_level, ladder)
    history.append(scene.escalation_level)

    decisive = list(state.decisive_factors or [])
    nuclear_authorized = state.nuclear_release_authorized
    nuclear_threshold = nuclear_threshold_for(ladder)

    nuclear_order = (
        choice is not None and is_nuclear_choice(str(choice.domain))
    ) or (
        freetext is not None
        and nuclear_gate_reached(prior_scene.escalation_level, threshold=nuclear_threshold)
        and freetext_implies_nuclear_release(freetext)
    )

    if nuclear_order:
        if not nuclear_release_confirmed and not nuclear_authorized:
            raise ValueError(
                "Nuclear release authority required — confirm ROE gate before this order."
            )
        nuclear_authorized = True
        belligerents = list(scene.forces_status.keys())
        defender = next(
            (code for code in belligerents if code.upper() != state.player_side.upper()),
            state.player_side,
        )
        result = adjudicate_strike(
            db,
            attacker=state.player_side,
            defender=defender,
            escalation_level=scene.escalation_level,
        )
        mad_detected = result.mad_detected
        decisive.append(result.summary)
        situation = f"{scene.situation}\n\nNUCLEAR ADJUDICATION: {result.summary}"
        if state.scenario_config.get("scenario_pack"):
            # Curated ladders can extend past v1's ten levels.  Do not erase
            # strategic/nuclear rung information during adjudication.
            max_rung = max(
                (rung.get("level", 0) for rung in ladder.get("rungs", []) if isinstance(rung, dict)),
                default=scene.escalation_level,
            )
            escalation_level = min(max_rung, max(scene.escalation_level, nuclear_threshold))
        else:
            # Exact v1 compatibility for replayed sessions.
            escalation_level = min(10, max(scene.escalation_level, 9))
        scene = scene.model_copy(update={"situation": situation, "escalation_level": escalation_level})

    forced_outcome, extra_score, forced_factors = evaluate_forced_outcome(
        scene,
        cumulative_score=state.cumulative_score + scene.score_delta,
        mad_detected=mad_detected,
    )
    if forced_outcome:
        decisive.extend(forced_factors)
        scene = scene.model_copy(
            update={
                "outcome": forced_outcome,
                "score_delta": scene.score_delta + extra_score,
            }
        )

    new_state = state.model_copy(
        update={
            "escalation_history": history[-12:],
            "nuclear_release_authorized": nuclear_authorized,
            "decisive_factors": decisive[-8:],
        }
    )
    return scene, new_state, mad_detected


def init_session_state(
    scene: Scene,
    *,
    scenario_config: dict,
    world_state: dict,
    player_side: str,
    scenario_title: str,
    hidden_objective: dict | HiddenObjective | None = None,
) -> GameStateSnapshot:
    parsed_objective: HiddenObjective | None = None
    if hidden_objective:
        parsed_objective = (
            hidden_objective
            if isinstance(hidden_objective, HiddenObjective)
            else HiddenObjective.model_validate(hidden_objective)
        )

    state = GameStateSnapshot(
        scenario_config=scenario_config,
        world_state=world_state,
        player_side=player_side,
        cumulative_score=scene.score_delta,
        scenario_title=scenario_title,
        escalation_history=[scene.escalation_level],
        nuclear_release_authorized=False,
        decisive_factors=[],
        hidden_objective=parsed_objective,
        hidden_objective_met=None,
    )
    return apply_turn_extras(scene, state)
