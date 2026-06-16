"""Turn-based wargame adjudication via LLM game master."""

from __future__ import annotations

import json
from collections.abc import Callable
from typing import Any

from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.models.game_session import GameSession, GameTurn
from app.prompts import load_prompt
from app.schemas.wargame import Choice, GameStateSnapshot, MapHighlight, Scene
from app.services.image_gen import attach_pending_image_status
from app.schemas.wargame import LLMDegradationInfo
from app.services.llm_adapter import LLM_USAGE_KEY, LLMDegradationStatus, create_llm_adapter
from app.services.wargame_context import (
    build_geography_context,
    build_wargame_context,
    coords_are_valid,
    format_escalation_reference,
    infer_scenario_domains,
    resolve_highlight_coords,
    resolve_theater_center,
)
from app.services.wargame_events import apply_turn_extras
from app.services.nuclear_adjudicator import (
    NUCLEAR_CHOICE_MIN_ESCALATION,
    freetext_implies_nuclear_release,
)
from app.services.prompt_safety import (
    MAX_SCENARIO_TEXT_LENGTH,
    build_repair_user_prompt,
    build_safe_fallback_scene,
    sanitize_user_input,
    validate_scene_output,
    wrap_user_content,
)
from app.services.wargame_mechanics import (
    apply_post_llm_mechanics,
    init_session_state,
    process_player_decision,
)
from app.services.prompt_metadata import compute_prompt_hash
from app.services.wargame_telemetry import append_session_telemetry, record_llm_calls


def _strip_llm_usage(raw: Any) -> tuple[Any, int | None]:
    """Remove adapter usage metadata before scene validation."""
    if not isinstance(raw, dict):
        return raw, None
    usage = raw.get(LLM_USAGE_KEY)
    if not isinstance(usage, dict):
        return raw, None
    tokens = usage.get("total_tokens")
    cleaned = {key: value for key, value in raw.items() if key != LLM_USAGE_KEY}
    return cleaned, int(tokens) if tokens is not None else None


def _adapter_llm_model(adapter: object) -> str | None:
    """Return adapter model id when present; tolerate test doubles without a model attr."""
    model = getattr(adapter, "model", None)
    return model if isinstance(model, str) else None


class WargameMaster:
    def __init__(self):
        self.adapter = create_llm_adapter()

    def start_game(
        self,
        db: Session,
        *,
        scenario_config: dict,
        world_state: dict,
        player_side: str,
        session: GameSession,
        scenario_context: str = "",
        hidden_objective: dict | None = None,
    ) -> Scene:
        """Open a new game session with turn 1."""
        iso_codes = [
            c.get("iso_code")
            for c in scenario_config.get("countries", [])
            if c.get("iso_code")
        ]
        world_context = build_wargame_context(db, iso_codes)
        geography_context = build_geography_context(scenario_config, world_state)
        scenario_title = _scenario_title(scenario_config)
        player_side = player_side.upper()

        system_prompt = self._build_system_prompt(
            player_side=player_side,
            scenario_title=scenario_title,
            world_context=world_context,
            geography_context=geography_context,
            scenario_context=scenario_context,
        )
        user_prompt = load_prompt(
            "game_master/opening",
            scenario_title=scenario_title,
            player_side=player_side,
            player_side_name=_country_name(world_state, player_side),
            scenario_config_json=json.dumps(scenario_config, indent=2),
            trigger_event=scenario_config.get("trigger_event", ""),
            belligerents_summary=_belligerents_summary(scenario_config),
            primary_theaters=", ".join(
                scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
            ),
            time_horizon_days=scenario_config.get("time_horizon_days", 30),
            world_context=world_context,
        )

        prompt_hash = compute_prompt_hash(system_prompt, user_prompt)
        scene, llm_calls, llm_tokens = self._call_llm_with_validation(
            system_prompt,
            user_prompt,
            expected_turn=1,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
        )
        llm_model = _adapter_llm_model(self.adapter)
        record_llm_calls(session.id, calls=llm_calls, tokens=llm_tokens)
        resolved_state = init_session_state(
            scene,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
            scenario_title=scenario_title,
            hidden_objective=hidden_objective,
        ).model_dump()

        turn = GameTurn(
            session_id=session.id,
            turn_number=1,
            parent_turn_id=None,
            scene=scene.model_dump(mode="json"),
            player_decision=None,
            resolved_state=resolved_state,
            llm_model=llm_model,
            prompt_hash=prompt_hash,
        )
        db.add(turn)
        session.current_turn = 1
        session.status = "complete" if scene.outcome else "active"
        if scene.outcome:
            session.outcome = scene.outcome
            session.final_score = resolved_state.get("cumulative_score")
        db.commit()
        db.refresh(turn)
        append_session_telemetry(session.id, "turn_resolve", turn=scene.turn)
        return scene

    def resolve_turn(
        self,
        db: Session,
        *,
        session: GameSession,
        choice_id: str | None = None,
        freetext: str | None = None,
        nuclear_release_confirmed: bool = False,
        on_progress: Callable[[str], None] | None = None,
    ) -> Scene:
        """Resolve the player's decision and emit the next turn."""
        prior_turn = (
            db.query(GameTurn)
            .filter(GameTurn.session_id == session.id)
            .order_by(GameTurn.turn_number.desc())
            .first()
        )
        if not prior_turn:
            raise ValueError("No prior turn found for session")

        prior_scene = Scene.model_validate(prior_turn.scene)
        resolved_state = GameStateSnapshot.model_validate(prior_turn.resolved_state or {})
        player_side = resolved_state.player_side
        scenario_config = resolved_state.scenario_config
        scenario_title = resolved_state.scenario_title or _scenario_title(scenario_config)

        iso_codes = [
            c.get("iso_code")
            for c in scenario_config.get("countries", [])
            if c.get("iso_code")
        ]
        world_context = build_wargame_context(db, iso_codes)
        geography_context = build_geography_context(
            scenario_config,
            resolved_state.world_state,
        )

        chosen_choice_json = "null"
        player_decision = ""
        matching: Choice | None = None
        sanitized_freetext: str | None = None
        if choice_id:
            matching = next((c for c in prior_scene.choices if c.id == choice_id), None)
            if not matching:
                raise ValueError(f"Unknown choice_id: {choice_id}")
            chosen_choice_json = json.dumps(matching.model_dump(mode="json"))
            player_decision = f"choice:{choice_id} — {matching.label}"
        elif freetext:
            sanitized_freetext = sanitize_user_input(freetext)
            wrapped_order = wrap_user_content(sanitized_freetext, label="PLAYER_ORDER")
            player_decision = f"freetext order (sandboxed):\n{wrapped_order}"
            if (
                prior_scene.escalation_level >= NUCLEAR_CHOICE_MIN_ESCALATION
                and freetext_implies_nuclear_release(sanitized_freetext)
                and not nuclear_release_confirmed
                and not resolved_state.nuclear_release_authorized
            ):
                raise ValueError(
                    "Nuclear release authority required — confirm ROE gate before this order."
                )
        else:
            raise ValueError("choice_id or freetext required")

        next_turn_number = prior_scene.turn + 1
        system_prompt = self._build_system_prompt(
            player_side=player_side,
            scenario_title=scenario_title,
            world_context=world_context,
            geography_context=geography_context,
        )
        user_prompt = load_prompt(
            "game_master/resolve_turn",
            turn_number=prior_scene.turn,
            next_turn_number=next_turn_number,
            scenario_title=scenario_title,
            player_side=player_side,
            sim_time=prior_scene.sim_time,
            escalation_level=prior_scene.escalation_level,
            player_decision=player_decision,
            chosen_choice_json=chosen_choice_json,
            prior_scene_json=json.dumps(prior_scene.model_dump(mode="json"), indent=2),
            turn_history_summary=_turn_history_summary(db, session.id),
            world_context=world_context,
        )

        prompt_hash = compute_prompt_hash(system_prompt, user_prompt)
        scene, llm_calls, llm_tokens = self._call_llm_with_validation(
            system_prompt,
            user_prompt,
            expected_turn=next_turn_number,
            scenario_config=scenario_config,
            world_state=resolved_state.world_state,
            prior_scene=prior_scene.model_dump(mode="json"),
            player_side=player_side,
            on_progress=on_progress,
        )
        if on_progress is not None:
            on_progress("preparing")
        llm_model = _adapter_llm_model(self.adapter)
        record_llm_calls(session.id, calls=llm_calls, tokens=llm_tokens)
        scene = apply_post_llm_mechanics(scene, resolved_state)
        scene, new_resolved_state, _mad = process_player_decision(
            db,
            scene=scene,
            prior_scene=prior_scene,
            choice=matching,
            state=resolved_state,
            nuclear_release_confirmed=nuclear_release_confirmed,
            freetext=sanitized_freetext,
        )
        cumulative_score = new_resolved_state.cumulative_score + scene.score_delta
        new_resolved_state = new_resolved_state.model_copy(
            update={"cumulative_score": cumulative_score}
        )
        new_resolved_state = apply_turn_extras(
            scene,
            new_resolved_state,
            inject_random_event=True,
        )

        turn = GameTurn(
            session_id=session.id,
            turn_number=scene.turn,
            parent_turn_id=prior_turn.id,
            scene=scene.model_dump(mode="json"),
            player_decision=player_decision,
            resolved_state=new_resolved_state.model_dump(),
            llm_model=llm_model,
            prompt_hash=prompt_hash,
        )
        db.add(turn)
        session.current_turn = scene.turn
        session.status = "complete" if scene.outcome else "active"
        if scene.outcome:
            session.outcome = scene.outcome
            session.final_score = new_resolved_state.cumulative_score
        db.commit()
        db.refresh(turn)
        append_session_telemetry(session.id, "turn_resolve", turn=scene.turn)
        return scene

    def _build_system_prompt(
        self,
        *,
        player_side: str,
        scenario_title: str,
        world_context: str,
        geography_context: str = "",
        scenario_context: str = "",
    ) -> str:
        world_knowledge = load_prompt("context/world_knowledge")
        system_contract = load_prompt("game_master/system")
        escalation_reference = format_escalation_reference()
        scenario_block = ""
        if scenario_context and scenario_context.strip():
            wrapped_context = wrap_user_content(
                sanitize_user_input(
                    scenario_context,
                    max_length=MAX_SCENARIO_TEXT_LENGTH,
                ),
                label="SCENARIO_CONTEXT",
            )
            scenario_block = f"---\n\n{wrapped_context}\n\n"
        return (
            f"{system_contract}\n\n"
            f"---\n\n{world_knowledge}\n\n"
            f"---\n\n{escalation_reference}\n\n"
            f"{scenario_block}"
            f"Active session:\n"
            f"- player_side: {player_side}\n"
            f"- scenario_title: {scenario_title}\n"
            f"- world_context:\n{world_context}\n"
            f"- geography_reference:\n{geography_context or 'No geography reference available.'}"
        )

    def _call_llm_with_validation(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        expected_turn: int,
        scenario_config: dict,
        world_state: dict,
        prior_scene: dict | None = None,
        player_side: str = "",
        on_progress: Callable[[str], None] | None = None,
    ) -> tuple[Scene, int, int | None]:
        last_error: Exception | None = None
        prompt = user_prompt
        llm_calls = 0
        llm_tokens: int | None = None

        for attempt in range(2):
            if on_progress is not None:
                on_progress("adjudicating" if attempt == 0 else "validating")
            try:
                raw = self.adapter.complete(
                    messages=[{"role": "user", "content": prompt}],
                    system_prompt=system_prompt,
                )
                llm_calls += 1
                cleaned, call_tokens = _strip_llm_usage(raw)
                if call_tokens is not None:
                    llm_tokens = (llm_tokens or 0) + call_tokens
                scene = validate_scene_output(cleaned, expected_turn=expected_turn)
                enriched = self._enrich_scene(
                    scene,
                    scenario_config=scenario_config,
                    world_state=world_state,
                )
                return (
                    self._attach_llm_degradation(enriched),
                    llm_calls,
                    llm_tokens,
                )
            except (ValidationError, ValueError, TypeError) as exc:
                last_error = exc
                if attempt == 0:
                    prompt = build_repair_user_prompt(
                        user_prompt,
                        str(exc),
                        expected_turn=expected_turn,
                    )
                    continue
                break

        fallback = build_safe_fallback_scene(
            expected_turn=expected_turn,
            prior_scene=prior_scene,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
        )
        return (
            self._attach_llm_degradation(
                self._enrich_scene(
                    fallback,
                    scenario_config=scenario_config,
                    world_state=world_state,
                )
            ),
            llm_calls,
            llm_tokens,
        )

    def _attach_llm_degradation(self, scene: Scene) -> Scene:
        status = getattr(self.adapter, "last_degradation", None)
        if not isinstance(status, LLMDegradationStatus) or not status.degraded:
            return scene
        return scene.model_copy(
            update={
                "llm_degradation": LLMDegradationInfo(
                    degraded=True,
                    active_provider=status.active_provider,
                    configured_provider=status.configured_provider,
                    message=status.message,
                )
            }
        )

    def _enrich_scene(
        self,
        scene: Scene,
        *,
        scenario_config: dict,
        world_state: dict,
    ) -> Scene:
        """Ground map highlights and active_domains in scenario geography."""
        fallback = resolve_theater_center(scenario_config, world_state)
        enriched_highlights: list[MapHighlight] = []
        for highlight in scene.map.highlights:
            coords = list(highlight.coords)
            if not coords_are_valid(coords):
                coords = list(
                    resolve_highlight_coords(
                        highlight.region,
                        scenario_config,
                        world_state,
                        fallback=fallback,
                    )
                )
            enriched_highlights.append(highlight.model_copy(update={"coords": coords}))

        focus_region = scene.map.focus_region.strip()
        if not focus_region:
            theaters = scenario_config.get("geographic_scope", {}).get(
                "primary_theaters", []
            )
            focus_region = theaters[0] if theaters else "Primary theater"

        choice_domains = [str(choice.domain) for choice in scene.choices]
        active_domains = infer_scenario_domains(
            scenario_config,
            active_domains=scene.active_domains,
            choice_domains=choice_domains,
            escalation_level=scene.escalation_level,
        )

        enriched = scene.model_copy(
            update={
                "map": scene.map.model_copy(
                    update={
                        "focus_region": focus_region,
                        "highlights": enriched_highlights,
                    }
                ),
                "active_domains": active_domains,
            }
        )
        enriched = attach_pending_image_status(enriched)
        return apply_post_llm_mechanics(
            enriched,
            GameStateSnapshot(
                scenario_config=scenario_config,
                world_state=world_state,
                player_side="",
                scenario_title="",
            ),
        )


def _scenario_title(scenario_config: dict) -> str:
    trigger = scenario_config.get("trigger_event", "Unnamed conflict")
    theaters = scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
    if theaters:
        return f"{trigger} ({', '.join(theaters[:2])})"
    return str(trigger)[:120]


def _country_name(world_state: dict, iso: str) -> str:
    for actor in world_state.get("actors", []):
        country = actor.get("country", {})
        if country.get("iso_code", "").upper() == iso.upper():
            return country.get("name", iso)
    return iso.upper()


def _belligerents_summary(scenario_config: dict) -> str:
    lines = []
    for country in scenario_config.get("countries", []):
        iso = country.get("iso_code", "???")
        role = country.get("role", "belligerent")
        name = country.get("name", iso)
        lines.append(f"- {iso} ({name}): {role}")
    return "\n".join(lines) or "- none identified"


def _turn_history_summary(db: Session, session_id) -> str:
    turns = (
        db.query(GameTurn)
        .filter(GameTurn.session_id == session_id)
        .order_by(GameTurn.turn_number.asc())
        .all()
    )
    if not turns:
        return "No prior turns."

    lines = []
    for turn in turns[-5:]:
        scene = turn.scene if isinstance(turn.scene, dict) else {}
        decision = turn.player_decision or "opening"
        lines.append(
            f"Turn {turn.turn_number}: decision={decision}; "
            f"escalation={scene.get('escalation_level', '?')}; "
            f"summary={str(scene.get('situation', ''))[:180]}"
        )
    return "\n".join(lines)