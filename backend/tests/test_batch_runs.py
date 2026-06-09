import uuid
from unittest.mock import patch

from app.models.scenario import Scenario


def _seed_scenario(db, user_id):
    scenario_id = uuid.uuid4()
    db.add(
        Scenario(
            id=scenario_id,
            prompt_text="Monte Carlo border scenario",
            status="ready",
            user_id=user_id,
            time_resolution="day",
            world_state_snapshot={
                "actors": [],
                "relationships": [],
                "geography": {},
                "_scenario_config": {
                    "valid": True,
                    "countries": [],
                    "time_horizon_days": 3,
                    "time_resolution": "day",
                },
            },
        )
    )
    db.flush()
    return scenario_id


def _mock_step_result(step_number: int, outcome_label: str):
    return {
        "step_number": step_number,
        "sim_time": f"Day {step_number}",
        "events": [
            {
                "event_type": "combat",
                "description": f"Engagement on day {step_number}",
                "location": {"lat": 35.3, "lng": 77.8},
                "actors": ["IND", "CHN"],
                "outcome": {"winner": outcome_label},
                "significance": "high",
            }
        ],
        "state_update": {
            "force_changes": [],
            "tension_level": 80 if outcome_label == "attacker_wins" else 40,
            "narrative_summary": f"Outcome: {outcome_label}",
            "outcome_label": outcome_label,
        },
    }


@patch("app.services.batch_runner.SimulationRunner")
def test_create_batch_run_returns_id(MockRunner, db, auth_user, client_db):
    scenario_id = _seed_scenario(db, auth_user["user_id"])
    mock_runner = MockRunner.return_value
    mock_runner.run_step.return_value = _mock_step_result(1, "attacker_wins")

    response = client_db.post(
        "/api/batch-runs",
        json={"scenario_id": str(scenario_id), "run_count": 2},
        headers=auth_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["id"]
    assert data["run_count"] == 2
    assert data["status"] in {"complete", "running", "failed"}
    assert len(data["child_run_ids"]) == 2


@patch("app.services.batch_runner.SimulationRunner")
def test_get_batch_run_returns_status_and_child_ids(
    MockRunner, db, auth_user, client_db
):
    scenario_id = _seed_scenario(db, auth_user["user_id"])
    mock_runner = MockRunner.return_value
    mock_runner.run_step.return_value = _mock_step_result(1, "attacker_wins")

    create_response = client_db.post(
        "/api/batch-runs",
        json={"scenario_id": str(scenario_id), "run_count": 2},
        headers=auth_user["headers"],
    )
    assert create_response.status_code == 200
    batch_id = create_response.json()["id"]

    response = client_db.get(
        f"/api/batch-runs/{batch_id}",
        headers=auth_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "complete"
    assert len(data["child_run_ids"]) == 2
    assert data["summary"]["runs"] == 2
    assert data["summary"]["completed"] == 2


@patch("app.services.batch_runner.SimulationRunner")
def test_non_owner_cannot_get_batch_run(MockRunner, db, auth_user, client_db):
    scenario_id = _seed_scenario(db, auth_user["user_id"])
    mock_runner = MockRunner.return_value
    mock_runner.run_step.return_value = _mock_step_result(1, "stalemate")

    create_response = client_db.post(
        "/api/batch-runs",
        json={"scenario_id": str(scenario_id), "run_count": 2},
        headers=auth_user["headers"],
    )
    assert create_response.status_code == 200
    batch_id = create_response.json()["id"]

    other_user = client_db.post(
        "/api/auth/register",
        json={
            "email": f"other-{uuid.uuid4().hex[:8]}@example.com",
            "password": "testpassword123",
            "display_name": "Other User",
            "accept_terms": True,
        },
    )
    assert other_user.status_code == 200
    other_headers = {
        "Authorization": f"Bearer {other_user.json()['access_token']}"
    }

    response = client_db.get(
        f"/api/batch-runs/{batch_id}",
        headers=other_headers,
    )

    assert response.status_code == 403