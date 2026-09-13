"""Turn-based wargame adjudication via LLM game master."""

from __future__ import annotations

import json
import logging
import os
from collections.abc import Callable

from sqlalchemy.orm import Session

from app.models.game_session import GameSession, GameTurn
from app.models.knowledge import ScenarioPack
from app.prompts import load_prompt
from app.schemas.wargame import (
    AdjudicationReveal, AnalystNote, Choice, GameStateSnapshot, MapHighlight,
    RedCommanderPlan, Scene,
)
from app.services.image_gen import attach_pending_image_status
from app.services.wargame_context import (
    build_geography_context,
    build_wargame_context,
    coords_are_valid,
    infer_scenario_domains,
    resolve_highlight_coords,
    resolve_theater_center,
)
from app.services.world_state_builder import WorldStateBuilder
from app.services.wargame_events import apply_turn_extras
from app.services.nuclear_adjudicator import (
    freetext_implies_nuclear_release,
)
from app.services.prompt_safety import sanitize_user_input, wrap_user_content
from app.services.wargame_serializers import sanitize_scenario_config
from app.services.wargame_mechanics import (
    apply_post_llm_mechanics,
    init_session_state,
    process_player_decision,
    validate_player_order_constraints,
)
from app.services.prompt_metadata import compute_prompt_hash
from app.services.wargame_telemetry import append_session_telemetry, record_llm_calls
from app.services.scenario_pack_runtime import (
    format_pack_constraints_context,
    hydrate_scene_provenance,
    resolve_scenario_config,
)
from app.services.escalation_engine import ladder_for_scenario, nuclear_threshold_for
from app.services.escalation_engine import allowed_domains_for_level
from app.services.adjudication import apply_binding_adjudication, compute_binding_adjudication
from app.services.red_cell import RedCell
from app.services.llm_adapter import create_llm_adapter
from app.services.analyst import build_analyst_debrief

# New extracted dependencies
from app.services.wargame_llm_client import WargameLLMClient, adapter_llm_model
from app.services.wargame_prompt_builder import (
    build_system_prompt,
    scenario_title,
    country_name,
    belligerents_summary,
    turn_history_summary,
)

logger = logging.getLogger(__name__)


def _persist_telemetry_best_effort(
    session_id, event: str, *, turn: int | None = None
) -> dict | None:
    """Persist post-commit telemetry without changing the action outcome.

    Game state is the source of truth and is committed before this hook runs.
    A local volume or object-store outage must therefore not make a successful
    start/decision look like a failed request. The structured retryable log is
    the private-beta handoff signal until a durable telemetry outbox is wired.
    """
    try:
        return append_session_telemetry(session_id, event, turn=turn)
    except Exception:
        logger.exception(
            "Retryable wargame telemetry persistence failure after committed action "
            "session=%s event=%s turn=%s",
            session_id,
            event,
            turn,
            extra={
                "telemetry_retryable": True,
                "telemetry_event": event,
                "telemetry_session_id": str(session_id),
                "telemetry_turn": turn,
            },
        )
        return None


class WargameMaster:
    def __init__(self):
        self.llm_client = WargameLLMClient()
        # Test runs retain deterministic/offline behavior; deployed games use the
        # configured provider as the Red cell's primary path.
        self.red_cell = RedCell(
            adapter=None if os.getenv("TESTING", "").lower() == "true" else create_llm_adapter()
        )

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
        scenario_config_resolved: bool = False,
    ) -> Scene:
        """Open a new game session with turn 1."""
        if not scenario_config_resolved:
            scenario_config, _ = resolve_scenario_config(db, scenario_config)
            if scenario_config.get("scenario_pack"):
                world_state = WorldStateBuilder(db, enable_external_enrichment=False).build(scenario_config)
        pack_ref = scenario_config.get("scenario_pack")
        pack = None
        if isinstance(pack_ref, dict):
            pack = (
                db.query(ScenarioPack)
                .filter(
                    ScenarioPack.slug == pack_ref.get("slug"),
                    ScenarioPack.version == pack_ref.get("version"),
                    ScenarioPack.status == "published",
                )
                .one_or_none()
            )
        if pack is not None:
            session.scenario_pack_slug = pack.slug
            session.scenario_pack_version = pack.version
        iso_codes = [
            c.get("iso_code")
            for c in scenario_config.get("countries", [])
            if c.get("iso_code")
        ]
        world_context = build_wargame_context(
            db, iso_codes,
            scenario_pack={"slug": pack.slug, "version": pack.version} if pack else None,
        )
        constraints_context = format_pack_constraints_context(scenario_config)
        if constraints_context:
            world_context = f"{world_context}\n\n{constraints_context}"
        geography_context = build_geography_context(scenario_config, world_state)
        title = scenario_title(scenario_config)
        player_side = player_side.upper()
        model_scenario_config = sanitize_scenario_config(scenario_config)

        system_prompt = build_system_prompt(
            player_side=player_side,
            scenario_title=title,
            world_context=world_context,
            geography_context=geography_context,
            scenario_context=scenario_context,
        )
        user_prompt = load_prompt(
            "game_master/opening",
            scenario_title=title,
            player_side=player_side,
            player_side_name=country_name(world_state, player_side),
            scenario_config_json=json.dumps(model_scenario_config, indent=2),
            trigger_event=scenario_config.get("trigger_event", ""),
            belligerents_summary=belligerents_summary(scenario_config),
            primary_theaters=", ".join(
                scenario_config.get("geographic_scope", {}).get("primary_theaters", [])
            ),
            time_horizon_days=scenario_config.get("time_horizon_days", 30),
            world_context=world_context,
        )

        prompt_hash = compute_prompt_hash(system_prompt, user_prompt)
        
        raw_scene, llm_calls, llm_tokens = self.llm_client.generate_scene(
            system_prompt,
            user_prompt,
            expected_turn=1,
            scenario_config=model_scenario_config,
            world_state=world_state,
            player_side=player_side,
        )
        
        scene = self._enrich_scene(
            raw_scene,
            scenario_config=scenario_config,
            world_state=world_state,
        )
        if pack is not None:
            opening_inputs = self._multicell_inputs(
                session_id=str(session.id), turn=1, scenario_config=scenario_config,
                player_side=player_side, escalation_level=scene.escalation_level,
                prior_scene=scene,
            )
            scene = apply_binding_adjudication(
                scene, opening_inputs["adjudication"], player_side=player_side,
            )
            scene = self._attach_multicell(scene, opening_inputs, db, session.id)
        
        llm_model = adapter_llm_model(self.llm_client.adapter)
        record_llm_calls(session.id, calls=llm_calls, tokens=llm_tokens)
        
        resolved_state = init_session_state(
            scene,
            scenario_config=scenario_config,
            world_state=world_state,
            player_side=player_side,
            scenario_title=title,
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
        _persist_telemetry_best_effort(session.id, "turn_resolve", turn=scene.turn)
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
        trusted_pack_ref = (
            (session.scenario_pack_slug, session.scenario_pack_version)
            if session.scenario_pack_slug and session.scenario_pack_version
            else None
        )
        scenario_config, pack = resolve_scenario_config(
            db, resolved_state.scenario_config, trusted_pack_ref=trusted_pack_ref,
        )
        if pack is not None:
            # Backfill refs for sessions created during the migration window.
            session.scenario_pack_slug = pack.slug
            session.scenario_pack_version = pack.version
        title = resolved_state.scenario_title or scenario_title(scenario_config)
        multicell = self._multicell_inputs(
            session_id=str(session.id), turn=prior_scene.turn + 1,
            scenario_config=scenario_config, player_side=player_side,
            escalation_level=prior_scene.escalation_level, prior_scene=prior_scene,
        ) if pack is not None else None

        iso_codes = [
            c.get("iso_code")
            for c in scenario_config.get("countries", [])
            if c.get("iso_code")
        ]
        world_context = build_wargame_context(
            db, iso_codes,
            scenario_pack={"slug": pack.slug, "version": pack.version} if pack else None,
        )
        constraints_context = format_pack_constraints_context(scenario_config)
        if constraints_context:
            world_context = f"{world_context}\n\n{constraints_context}"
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
            validate_player_order_constraints(
                sanitized_freetext,
                scenario_config,
                escalation_level=prior_scene.escalation_level,
            )
            wrapped_order = wrap_user_content(sanitized_freetext, label="PLAYER_ORDER")
            player_decision = f"freetext order (sandboxed):\n{wrapped_order}"
            if (
                prior_scene.escalation_level >= nuclear_threshold_for(
                    ladder_for_scenario(scenario_config)
                )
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
        system_prompt = build_system_prompt(
            player_side=player_side,
            scenario_title=title,
            world_context=world_context,
            binding_adjudication_json=json.dumps(multicell["adjudication"].model_dump(), indent=2) if multicell else "Not applicable for legacy sessions.",
            red_commander_plan_json=json.dumps(multicell["red_plan"].model_dump(), indent=2) if multicell else "Not applicable for legacy sessions.",
            geography_context=geography_context,
        )
        user_prompt = load_prompt(
            "game_master/resolve_turn",
            turn_number=prior_scene.turn,
            next_turn_number=next_turn_number,
            scenario_title=title,
            player_side=player_side,
            sim_time=prior_scene.sim_time,
            escalation_level=prior_scene.escalation_level,
            player_decision=player_decision,
            chosen_choice_json=chosen_choice_json,
            prior_scene_json=json.dumps(prior_scene.model_dump(mode="json"), indent=2),
            turn_history_summary=turn_history_summary(db, session.id),
            world_context=world_context,
            binding_adjudication_json=json.dumps(multicell["adjudication"].model_dump(), indent=2) if multicell else "Not applicable for legacy sessions.",
            red_commander_plan_json=json.dumps(multicell["red_plan"].model_dump(), indent=2) if multicell else "Not applicable for legacy sessions.",
        )

        prompt_hash = compute_prompt_hash(system_prompt, user_prompt)
        model_scenario_config = sanitize_scenario_config(scenario_config)
        
        raw_scene, llm_calls, llm_tokens = self.llm_client.generate_scene(
            system_prompt,
            user_prompt,
            expected_turn=next_turn_number,
            scenario_config=model_scenario_config,
            world_state=resolved_state.world_state,
            prior_scene=prior_scene.model_dump(mode="json"),
            player_side=player_side,
            on_progress=on_progress,
        )
        if on_progress is not None:
            on_progress("preparing")
            
        scene = self._enrich_scene(
            raw_scene,
            scenario_config=scenario_config,
            world_state=resolved_state.world_state,
        )
        if multicell:
            scene = apply_binding_adjudication(
                scene, multicell["adjudication"], player_side=player_side,
            )
            scene = self._attach_multicell(scene, multicell, db, session.id)
            
        llm_model = adapter_llm_model(self.llm_client.adapter)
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
        # Nuclear adjudication can adjust escalation after the initial Scene
        # enrichment; keep the displayed authored ladder state in sync.
        scene = hydrate_scene_provenance(scene, scenario_config)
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
        _persist_telemetry_best_effort(session.id, "turn_resolve", turn=scene.turn)
        return scene

    def _multicell_inputs(self, *, session_id: str, turn: int, scenario_config: dict,
                          player_side: str, escalation_level: int, prior_scene: Scene) -> dict:
        """Build generic mechanics before White narration; this data is authoritative."""
        ladder = ladder_for_scenario(scenario_config)
        allowed = allowed_domains_for_level(escalation_level, ladder)
        actors = scenario_config.get("actors", []) or scenario_config.get("countries", [])
        opponent = next((str(a.get("id") or a.get("iso_code")) for a in actors
                         if isinstance(a, dict) and str(a.get("id") or a.get("iso_code", "")).upper() != player_side), "opponent")
        objectives = [str(o.get("summary") or o.get("label")) for o in scenario_config.get("objectives", []) if isinstance(o, dict)]
        mechanics = self._mechanics_inputs(scenario_config, prior_scene)
        adjudication = compute_binding_adjudication(seed=f"{session_id}:{turn}", **mechanics)
        red_plan = self.red_cell.plan(actor=opponent, objectives=objectives, ladder_level=escalation_level,
            allowed_domains=allowed, prior_scene=prior_scene.model_dump(mode="json"), seed=f"{session_id}:{turn}")
        return {"adjudication": adjudication, "red_plan": red_plan}

    @staticmethod
    def _mechanics_inputs(scenario_config: dict, prior_scene: Scene) -> dict:
        """Extract pack/world mechanics rather than silently using model defaults."""
        scope = scenario_config.get("geographic_scope", {}) or {}
        mechanics = scenario_config.get("mechanics", {}) or {}
        force_status = prior_scene.forces_status or {}
        readiness = [status.readiness for status in force_status.values()]
        return {
            "force_ratio": float(mechanics.get("force_ratio", scope.get("force_ratio", 1.0))),
            "terrain": str(mechanics.get("terrain", scope.get("terrain", ""))),
            "logistics": float(mechanics.get("logistics", scope.get("logistics", sum(readiness) / len(readiness) if readiness else 0.5))),
            "doctrine": float(mechanics.get("doctrine_match", scenario_config.get("doctrine_match", 0.5))),
        }

    def _attach_multicell(self, scene: Scene, inputs: dict, db: Session, session_id) -> Scene:
        """Persist deterministic inputs beside White's scene, never accepting model substitutions."""
        turns = db.query(GameTurn).filter(GameTurn.session_id == session_id).order_by(GameTurn.turn_number).all()
        debrief = build_analyst_debrief(persisted_turns=[{"turn_number": turn.turn_number, "scene": turn.scene} for turn in turns])
        return scene.model_copy(update={
            "red_commander_plan": RedCommanderPlan.model_validate(inputs["red_plan"].model_dump()),
            "adjudication": AdjudicationReveal.model_validate(inputs["adjudication"].model_dump()),
            "analyst_note": AnalystNote.model_validate(debrief.model_dump()),
        })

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
        enriched = hydrate_scene_provenance(enriched, scenario_config)
        return apply_post_llm_mechanics(
            enriched,
            GameStateSnapshot(
                scenario_config=scenario_config,
                world_state=world_state,
                player_side="",
                scenario_title="",
            ),
        )
