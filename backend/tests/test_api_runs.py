from unittest.mock import patch
from uuid import UUID


from app.database import SessionLocal
from app.models.chat import ChatMessage
from app.models.country import Country
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.chat import UserNote



def _create_run_fixture(
    prompt_text: str = "India-China escalation",
    user_id=None,
):
    db = SessionLocal()
    try:
        scenario = Scenario(
            prompt_text=prompt_text,
            status="complete",
            user_id=user_id,
            time_resolution="day",
            world_state_snapshot={
                "actors": [],
                "relationships": [],
                "geography": {},
                "recent_context": "",
                "_scenario_config": {
                    "valid": True,
                    "countries": [],
                    "trigger_event": "Border escalation",
                    "conflict_type": "conventional_war",
                    "geographic_scope": {"primary_theaters": ["LAC"], "region": "Asia"},
                    "implied_alliances": [],
                    "time_horizon_days": 5,
                    "time_resolution": "day",
                },
            },
        )
        db.add(scenario)
        db.flush()

        run = SimulationRun(
            scenario_id=scenario.id,
            run_number=1,
            total_steps=1,
            outcome_summary={"tension_level": 82},
            llm_provider="test/mock",
        )
        db.add(run)
        db.flush()

        event = SimulationEvent(
            run_id=run.id,
            step_number=1,
            event_type="combat",
            description="Initial border clash near the LAC.",
            location="POINT(77.8 35.3)",
            data={
                "event_type": "combat",
                "description": "Initial border clash near the LAC.",
                "location": {"lat": 35.3, "lng": 77.8},
                "actors": ["IND", "CHN"],
                "outcome": {"casualties": 12},
                "significance": "high",
            },
            sim_time="Day 1",
        )
        db.add(event)
        db.commit()
        return str(scenario.id), str(run.id)
    finally:
        db.close()


def test_scenario_playback_endpoint_groups_steps(client, auth_user):
    scenario_id, _ = _create_run_fixture(
        "Playback test scenario", user_id=auth_user["user_id"]
    )

    response = client.get(
        f"/api/scenarios/{scenario_id}/playback", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()
    assert data["run"]["scenario_id"] == scenario_id
    assert len(data["steps"]) == 1
    assert data["steps"][0]["events"][0]["actors"] == ["IND", "CHN"]


def test_chat_endpoint_creates_forked_scenario(client, auth_user):
    _, run_id = _create_run_fixture("Fork test scenario", user_id=auth_user["user_id"])

    with patch("app.routers.chat.ResearchAgent") as MockResearchAgent:
        MockResearchAgent.return_value.answer.return_value = {
            "reply": "Forking this branch gives India the initiative.",
            "fork_scenario": True,
            "modification": "India launches a preemptive air campaign on Day 1.",
        }

        response = client.post(
            f"/api/runs/{run_id}/chat",
            json={"message": "What if India strikes first?"},
            headers=auth_user["headers"],
        )

    assert response.status_code == 200
    data = response.json()
    assert data["triggered_fork"] is True
    assert data["fork_scenario_id"] is not None

    db = SessionLocal()
    try:
        fork_scenario = db.get(Scenario, UUID(data["fork_scenario_id"]))
        assert fork_scenario is not None
        assert fork_scenario.status == "ready"
        assert fork_scenario.world_state_snapshot["_branch"]["parent_run_id"] == run_id
        assert fork_scenario.world_state_snapshot["_branch"]["branch_from_step"] == 1
    finally:
        db.close()


def test_run_report_endpoint_returns_markdown(client, auth_user):
    _, run_id = _create_run_fixture("Report test scenario", user_id=auth_user["user_id"])

    db = SessionLocal()
    try:
        db.add(ChatMessage(run_id=UUID(run_id), role="user", content="Summarize the main risks."))
        db.commit()
    finally:
        db.close()

    response = client.get(
        f"/api/runs/{run_id}/report", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()
    assert data["filename"].endswith(".md")
    assert data["filename"].startswith("kshetranetra-run-")
    assert "Report test scenario" in data["content"]


def test_run_report_pdf_endpoint_returns_pdf(client, auth_user):
    _, run_id = _create_run_fixture(
        "PDF report test scenario", user_id=auth_user["user_id"]
    )

    response = client.get(
        f"/api/runs/{run_id}/report/pdf", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    # PDF files start with %PDF
    assert response.content[:5] == b"%PDF-"
    assert b"KSHETRANETRA" in response.content.upper() or len(response.content) > 100


def test_delete_scenario_cleans_up_associated_runs_and_artifacts(client, auth_user):
    scenario_id, run_id = _create_run_fixture(
        "Delete cleanup scenario", user_id=auth_user["user_id"]
    )

    db = SessionLocal()
    try:
        country = Country(name="India", iso_code="IND", is_current=True)
        db.add(country)
        db.flush()

        db.add(
            ChatMessage(
                run_id=UUID(run_id),
                role="assistant",
                content="Cleanup test assistant note.",
                triggered_fork=False,
            )
        )
        db.add(
            UserNote(
                scenario_id=UUID(scenario_id),
                content="Scenario-level annotation to verify cleanup.",
            )
        )
        db.add(
            ForcePosition(
                run_id=UUID(run_id),
                step_number=1,
                country_id=country.id,
                unit_type="army",
                label="1st Corps",
                latitude=28.6,
                longitude=77.2,
                strength=0.9,
                status="deployed",
                data={"source": "test"},
            )
        )
        db.add(
            SupplyLine(
                run_id=UUID(run_id),
                step_number=1,
                country_id=country.id,
                from_lat=28.6,
                from_lng=77.2,
                to_lat=29.6,
                to_lng=78.2,
                label="Delhi corridor",
                route_type="land",
                status="active",
                data={"source": "test"},
            )
        )
        db.add(
            AirDefenseZone(
                run_id=UUID(run_id),
                step_number=1,
                country_id=country.id,
                center_lat=28.6,
                center_lng=77.2,
                radius_km=150.0,
                system_name="Test SAM",
                status="active",
                data={"source": "test"},
            )
        )
        db.commit()
    finally:
        db.close()

    response = client.delete(
        f"/api/scenarios/{scenario_id}", headers=auth_user["headers"]
    )

    assert response.status_code == 204

    db = SessionLocal()
    try:
        assert db.get(Scenario, UUID(scenario_id)) is None
        assert db.get(SimulationRun, UUID(run_id)) is None
        assert db.query(SimulationEvent).filter(SimulationEvent.run_id == UUID(run_id)).count() == 0
        assert db.query(ChatMessage).filter(ChatMessage.run_id == UUID(run_id)).count() == 0
        assert db.query(UserNote).filter(UserNote.scenario_id == UUID(scenario_id)).count() == 0
        assert db.query(ForcePosition).filter(ForcePosition.run_id == UUID(run_id)).count() == 0
        assert db.query(SupplyLine).filter(SupplyLine.run_id == UUID(run_id)).count() == 0
        assert db.query(AirDefenseZone).filter(AirDefenseZone.run_id == UUID(run_id)).count() == 0
    finally:
        db.close()


def test_branch_playback_includes_parent_history(client, auth_user):
    scenario_id, run_id = _create_run_fixture(
        "Branch playback scenario", user_id=auth_user["user_id"]
    )

    db = SessionLocal()
    try:
        fork_scenario = Scenario(
            prompt_text="Branch playback scenario\n\nForked simulation directive: escalate to airstrikes",
            status="complete",
            user_id=auth_user["user_id"],
            time_resolution="day",
            world_state_snapshot={
                "actors": [],
                "relationships": [],
                "geography": {},
                "recent_context": "Branch directive: escalate to airstrikes",
                "_scenario_config": {
                    "valid": True,
                    "countries": [],
                    "trigger_event": "Escalation",
                    "conflict_type": "conventional_war",
                    "geographic_scope": {"primary_theaters": ["LAC"], "region": "Asia"},
                    "implied_alliances": [],
                    "time_horizon_days": 5,
                    "time_resolution": "day",
                },
                "_branch": {
                    "parent_run_id": run_id,
                    "parent_scenario_id": scenario_id,
                    "branch_from_step": 1,
                    "previous_steps": [],
                    "modification": "Escalate to airstrikes",
                },
            },
        )
        db.add(fork_scenario)
        db.flush()

        fork_run = SimulationRun(
            scenario_id=fork_scenario.id,
            run_number=1,
            total_steps=2,
            outcome_summary={"tension_level": 94},
            llm_provider="test/mock",
        )
        db.add(fork_run)
        db.flush()

        db.add(
            SimulationEvent(
                run_id=fork_run.id,
                step_number=2,
                event_type="combat",
                description="Branch run escalates into coordinated airstrikes.",
                location="POINT(78.2 34.4)",
                data={
                    "event_type": "combat",
                    "description": "Branch run escalates into coordinated airstrikes.",
                    "location": {"lat": 34.4, "lng": 78.2},
                    "actors": ["IND", "CHN"],
                    "outcome": {"casualties": 20},
                    "significance": "critical",
                },
                sim_time="Day 2",
            )
        )
        db.commit()
        fork_scenario_id = str(fork_scenario.id)
    finally:
        db.close()

    response = client.get(
        f"/api/scenarios/{fork_scenario_id}/playback", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()
    assert [step["step_number"] for step in data["steps"]] == [1, 2]


def test_compare_runs_with_branch(client, auth_user):
    """Compare a parent run with a forked run and verify shared/divergent events."""
    # Create parent scenario and run
    scenario_id, parent_run_id = _create_run_fixture(
        "Compare parent scenario", user_id=auth_user["user_id"]
    )

    # Add a second event to the parent run at step 2
    db = SessionLocal()
    try:
        db.add(
            SimulationEvent(
                run_id=UUID(parent_run_id),
                step_number=2,
                event_type="diplomatic",
                description="UN calls for ceasefire.",
                data={"event_type": "diplomatic", "description": "UN calls for ceasefire."},
                sim_time="Day 2",
            )
        )
        db.commit()
    finally:
        db.close()

    # Create a forked scenario branching from step 1
    db = SessionLocal()
    try:
        fork_scenario = Scenario(
            prompt_text="Compare forked scenario",
            status="complete",
            user_id=auth_user["user_id"],
            time_resolution="day",
            world_state_snapshot={
                "actors": [],
                "relationships": [],
                "geography": {},
                "recent_context": "",
                "_scenario_config": {
                    "valid": True,
                    "countries": [],
                    "trigger_event": "Escalation",
                    "conflict_type": "conventional_war",
                    "geographic_scope": {"primary_theaters": ["LAC"], "region": "Asia"},
                    "implied_alliances": [],
                    "time_horizon_days": 5,
                    "time_resolution": "day",
                },
                "_branch": {
                    "parent_run_id": parent_run_id,
                    "parent_scenario_id": scenario_id,
                    "branch_from_step": 1,
                    "previous_steps": [],
                    "modification": "India launches preemptive strike",
                },
            },
        )
        db.add(fork_scenario)
        db.flush()

        fork_run = SimulationRun(
            scenario_id=fork_scenario.id,
            run_number=1,
            total_steps=2,
            outcome_summary={"tension_level": 95},
            llm_provider="test/mock",
        )
        db.add(fork_run)
        db.flush()

        db.add(
            SimulationEvent(
                run_id=fork_run.id,
                step_number=2,
                event_type="combat",
                description="India launches preemptive airstrikes.",
                data={"event_type": "combat", "description": "India launches preemptive airstrikes."},
                sim_time="Day 2",
            )
        )
        db.commit()
        fork_run_id = str(fork_run.id)
    finally:
        db.close()

    # Compare the two runs
    response = client.get(
        f"/api/runs/compare?run_a={parent_run_id}&run_b={fork_run_id}",
        headers=auth_user["headers"],
    )

    assert response.status_code == 200
    data = response.json()

    # Run summaries
    assert data["run_a"]["id"] == parent_run_id
    assert data["run_b"]["id"] == fork_run_id

    # Shared events: step 1 from the parent run (before divergence)
    assert len(data["shared_events"]) == 1
    assert data["shared_events"][0]["step_number"] == 1

    # Divergent events: step 2 differs between the two runs
    assert len(data["divergent_events_a"]) == 1
    assert data["divergent_events_a"][0]["step_number"] == 2
    assert data["divergent_events_a"][0]["event_type"] == "diplomatic"

    assert len(data["divergent_events_b"]) == 1
    assert data["divergent_events_b"][0]["step_number"] == 2
    assert data["divergent_events_b"][0]["event_type"] == "combat"

    # Diff summary
    assert data["diff_summary"]["divergence_step"] == 1
    assert data["diff_summary"]["shared_event_count"] == 1
    assert data["diff_summary"]["divergent_a_count"] == 1
    assert data["diff_summary"]["divergent_b_count"] == 1


def test_share_run_creates_token(client, auth_user):
    _, run_id = _create_run_fixture(
        "Share test scenario", user_id=auth_user["user_id"]
    )

    response = client.post(
        f"/api/runs/{run_id}/share", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()
    assert "share_url" in data
    assert data["share_url"].startswith("/shared/")
    token = data["share_url"].split("/shared/")[1]
    assert len(token) == 12


def test_share_run_returns_same_token(client, auth_user):
    _, run_id = _create_run_fixture(
        "Share idempotent test", user_id=auth_user["user_id"]
    )

    response1 = client.post(
        f"/api/runs/{run_id}/share", headers=auth_user["headers"]
    )
    response2 = client.post(
        f"/api/runs/{run_id}/share", headers=auth_user["headers"]
    )

    assert response1.json()["share_url"] == response2.json()["share_url"]


def test_shared_briefing_returns_data(client, auth_user):
    _, run_id = _create_run_fixture(
        "Shared briefing test", user_id=auth_user["user_id"]
    )

    share_response = client.post(
        f"/api/runs/{run_id}/share", headers=auth_user["headers"]
    )
    token = share_response.json()["share_url"].split("/shared/")[1]

    response = client.get(f"/api/shared/{token}")

    assert response.status_code == 200
    data = response.json()
    assert data["scenario_prompt"] == "Shared briefing test"
    assert data["run_number"] == 1
    assert len(data["events"]) == 1
    assert data["events"][0]["event_type"] == "combat"


def test_shared_briefing_invalid_token_returns_404(client):
    response = client.get("/api/shared/invalidtoken1")

    assert response.status_code == 404


def test_compare_runs_different_scenarios_returns_400(client, auth_user):
    """Comparing runs from unrelated scenarios should return 400."""
    _, run_id_a = _create_run_fixture(
        "Unrelated scenario A", user_id=auth_user["user_id"]
    )
    _, run_id_b = _create_run_fixture(
        "Unrelated scenario B", user_id=auth_user["user_id"]
    )

    response = client.get(
        f"/api/runs/compare?run_a={run_id_a}&run_b={run_id_b}",
        headers=auth_user["headers"],
    )

    assert response.status_code == 400
    assert "do not share a scenario" in response.json()["detail"]
