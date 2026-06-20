from collections import OrderedDict
from typing import Any

from app.models.simulation import SimulationEvent


def parse_location(location_value: Any) -> dict[str, float] | None:
    if not location_value:
        return None

    if isinstance(location_value, str) and location_value.startswith("POINT(") and location_value.endswith(")"):
        raw_value = location_value.removeprefix("POINT(").removesuffix(")")
        lng, lat = raw_value.split()
        return {"lat": float(lat), "lng": float(lng)}

    return None


def serialize_simulation_event(event: SimulationEvent) -> dict[str, Any]:
    return {
        "id": event.id,
        "step_number": event.step_number,
        "event_type": event.event_type,
        "description": event.description,
        "location": parse_location(event.location),
        "data": event.data,
        "sim_time": event.sim_time,
        "created_at": event.created_at,
    }


def build_step_payloads(events: list[SimulationEvent]) -> list[dict[str, Any]]:
    steps: OrderedDict[int, dict[str, Any]] = OrderedDict()

    for event in events:
        step = steps.setdefault(
            event.step_number,
            {
                "step_number": event.step_number,
                "sim_time": event.sim_time,
                "events": [],
                "state_update": {
                    "force_changes": [],
                    "tension_level": 0,
                    "narrative_summary": "",
                },
            },
        )

        payload = dict(event.data or {})
        payload.setdefault("event_type", event.event_type)
        payload.setdefault("description", event.description)
        payload.setdefault("location", parse_location(event.location))
        payload.setdefault("actors", [])
        payload.setdefault("outcome", None)
        payload.setdefault("significance", "medium")
        step["events"].append(payload)

    return list(steps.values())


def normalize_step_payload(step: dict[str, Any]) -> dict[str, Any]:
    normalized = dict(step)
    normalized.setdefault("step_number", 0)
    normalized.setdefault("sim_time", f"Day {normalized['step_number']}")
    normalized.setdefault("events", [])
    normalized.setdefault(
        "state_update",
        {
            "force_changes": [],
            "tension_level": 0,
            "narrative_summary": "",
        },
    )
    return normalized
