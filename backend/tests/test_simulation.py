import json
from unittest.mock import patch, MagicMock

from app.services.simulation_runner import SimulationRunner


def test_run_step_returns_simulation_event():
    mock_event = {
        "step_number": 1,
        "sim_time": "Day 1",
        "events": [
            {
                "event_type": "movement",
                "description": "PLA mobilizes 76th Group Army toward Depsang",
                "location": {"lat": 35.3, "lng": 77.8},
                "actors": ["CHN"],
                "outcome": None,
                "significance": "high",
            }
        ],
        "state_update": {
            "force_changes": [],
            "tension_level": 80,
            "narrative_summary": "China begins offensive preparations...",
        },
    }

    with patch("app.services.simulation_runner.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_event

        runner = SimulationRunner()
        world_state = {"actors": [], "relationships": [], "geography": {}}
        result = runner.run_step(world_state, step_number=1, previous_events=[])

        assert result["step_number"] == 1
        assert len(result["events"]) == 1
        assert result["events"][0]["event_type"] == "movement"


def test_run_step_includes_operator_profile_in_prompt():
    mock_event = {
        "step_number": 1,
        "sim_time": "Day 1",
        "events": [],
        "state_update": {
            "force_changes": [],
            "tension_level": 40,
            "narrative_summary": "Baseline summary.",
        },
    }

    with patch("app.services.simulation_runner.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_event

        runner = SimulationRunner()
        world_state = {"actors": [], "relationships": [], "geography": {}}
        runner.run_step(
            world_state,
            step_number=1,
            previous_events=[],
            run_profile={"tempo": "fast", "intensity": "high"},
        )

        call_kwargs = MockAdapter.return_value.complete.call_args.kwargs
        prompt = call_kwargs["messages"][0]["content"]
        assert "tempo=fast intensity=high" in prompt
        assert "Event target: generate roughly 3-5 events" in prompt
