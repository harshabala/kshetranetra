"""Synchronous Monte Carlo batch simulation execution."""

from __future__ import annotations

import secrets
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.config import settings
from app.models.batch_run import BatchRun
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.services.map_layer_extractor import extract_map_layers
from app.services.playback import normalize_step_payload
from app.services.simulation_runner import SimulationRunner, normalize_run_profile

OUTCOME_LABELS = ("attacker_wins", "defender_wins", "stalemate")


def planned_llm_calls(run_count: int, scenario: Scenario) -> int:
    """Number of simulation-step LLM calls a batch will make (for quota charging)."""
    snapshot = dict(scenario.world_state_snapshot or {})
    config = snapshot.get("_scenario_config") or {"time_horizon_days": 5}
    total_steps = _scaled_time_horizon(
        int(config.get("time_horizon_days", 5)), normalize_run_profile(None)["tempo"]
    )
    branch_context = snapshot.get("_branch") or {}
    start_step = (
        int(branch_context.get("branch_from_step", 0)) + 1
        if branch_context.get("previous_steps")
        else 1
    )
    if total_steps < start_step:
        total_steps = start_step + 2
    return max(0, run_count * (total_steps - start_step + 1))


def execute_batch_run(batch_run: BatchRun, scenario: Scenario, db: Session) -> None:
    """Run N simulations synchronously and aggregate outcomes into batch_run.summary."""
    batch_run.status = "running"
    db.commit()

    snapshot = dict(scenario.world_state_snapshot or {})
    config = snapshot.get("_scenario_config") or {
        "time_horizon_days": 5,
        "time_resolution": scenario.time_resolution or "day",
    }
    world_state = _strip_snapshot_metadata(snapshot)
    branch_context = snapshot.get("_branch")
    run_profile = normalize_run_profile(None)

    total_steps = _scaled_time_horizon(
        int(config.get("time_horizon_days", 5)), run_profile["tempo"]
    )
    previous_events_seed = [
        normalize_step_payload(step)
        for step in (branch_context or {}).get("previous_steps", [])
    ]
    branch_from_step = int((branch_context or {}).get("branch_from_step", 0))
    start_step = branch_from_step + 1 if previous_events_seed else 1
    if total_steps < start_step:
        total_steps = start_step + 2

    runner = SimulationRunner()
    child_run_ids: list[str] = []
    completed = 0
    failed = 0
    outcome_counts = {label: 0 for label in OUTCOME_LABELS}
    total_events = 0

    try:
        for run_index in range(batch_run.run_count):
            random_seed = secrets.randbelow(1_000_000)
            run_profile_with_seed = {**run_profile, "random_seed": random_seed}

            run = SimulationRun(
                scenario_id=scenario.id,
                run_number=_next_run_number(db, scenario.id),
                llm_provider=f"{settings.llm_provider}/{settings.llm_model}",
            )
            db.add(run)
            db.flush()

            previous_events = list(previous_events_seed)
            step_result: dict = {}
            run_failed = False

            try:
                for step in range(start_step, total_steps + 1):
                    step_result = runner.run_step(
                        world_state,
                        step,
                        previous_events,
                        run_profile_with_seed,
                    )

                    for event_data in step_result.get("events", []):
                        location = event_data.get("location")
                        location_wkt = (
                            f"POINT({location['lng']} {location['lat']})"
                            if location
                            else None
                        )
                        db_event = SimulationEvent(
                            run_id=run.id,
                            step_number=step,
                            event_type=event_data["event_type"],
                            description=event_data["description"],
                            location=location_wkt,
                            data=event_data,
                            sim_time=step_result.get("sim_time", f"Day {step}"),
                        )
                        db.add(db_event)
                        extract_map_layers(db, run.id, step, event_data)

                    previous_events.append(step_result)

                run.total_steps = total_steps
                run.completed_at = datetime.now(timezone.utc)
                run.outcome_summary = step_result.get("state_update", {})
                completed += 1

                event_count = (
                    db.query(SimulationEvent)
                    .filter(SimulationEvent.run_id == run.id)
                    .count()
                )
                total_events += event_count

                final_event = (
                    db.query(SimulationEvent)
                    .filter(SimulationEvent.run_id == run.id)
                    .order_by(
                        SimulationEvent.step_number.desc(),
                        SimulationEvent.created_at.desc(),
                    )
                    .first()
                )
                label = _extract_outcome_label(run, final_event)
                outcome_counts[label] = outcome_counts.get(label, 0) + 1
            except Exception:
                run_failed = True
                failed += 1

            if not run_failed:
                child_run_ids.append(str(run.id))
            db.commit()

        avg_events = round(total_events / completed, 2) if completed else 0.0
        batch_run.child_run_ids = child_run_ids
        batch_run.summary = {
            "runs": batch_run.run_count,
            "completed": completed,
            "failed": failed,
            "outcomes": outcome_counts,
            "avg_events": avg_events,
        }
        batch_run.status = "complete" if failed == 0 else ("failed" if completed == 0 else "complete")
        batch_run.completed_at = datetime.now(timezone.utc)
        db.commit()
    except Exception:
        batch_run.status = "failed"
        batch_run.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise


def _extract_outcome_label(run: SimulationRun, final_event: SimulationEvent | None) -> str:
    summary = run.outcome_summary or {}
    explicit = summary.get("outcome_label") or summary.get("winner")
    if isinstance(explicit, str):
        normalized = explicit.lower().replace(" ", "_")
        if normalized in OUTCOME_LABELS:
            return normalized
        if normalized in {"attacker", "aggressor"}:
            return "attacker_wins"
        if normalized in {"defender", "defense"}:
            return "defender_wins"

    if final_event and isinstance(final_event.data, dict):
        outcome = final_event.data.get("outcome")
        if isinstance(outcome, dict):
            winner = outcome.get("winner") or outcome.get("result")
            if isinstance(winner, str):
                normalized = winner.lower().replace(" ", "_")
                if "attacker" in normalized or "aggressor" in normalized:
                    return "attacker_wins"
                if "defender" in normalized or "defense" in normalized:
                    return "defender_wins"
                if "stalemate" in normalized or "draw" in normalized:
                    return "stalemate"

    tension = summary.get("tension_level")
    if isinstance(tension, (int, float)):
        if tension >= 75:
            return "attacker_wins"
        if tension <= 25:
            return "defender_wins"

    return "stalemate"


def _strip_snapshot_metadata(snapshot: dict) -> dict:
    return {key: value for key, value in snapshot.items() if not key.startswith("_")}


def _next_run_number(db: Session, scenario_id) -> int:
    existing = (
        db.query(SimulationRun)
        .filter(SimulationRun.scenario_id == scenario_id)
        .order_by(SimulationRun.run_number.desc())
        .first()
    )
    return (existing.run_number + 1) if existing else 1


def _scaled_time_horizon(base_steps: int, tempo: str) -> int:
    multiplier = {
        "fast": 0.75,
        "balanced": 1.0,
        "deliberate": 1.25,
    }.get(tempo, 1.0)
    return max(3, min(8, int(round(base_steps * multiplier))))