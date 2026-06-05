from uuid import UUID

from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models.country import Country
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun

client = TestClient(app)


def _create_layer_fixture(user_id=None):
    """Create a scenario, run, country, and map layer records for testing."""
    db = SessionLocal()
    try:
        country = Country(
            name="TestCountry",
            iso_code="TC",
            region="Test Region",
        )
        db.add(country)
        db.flush()

        scenario = Scenario(
            prompt_text="Map layer test scenario",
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
                    "trigger_event": "Test",
                    "conflict_type": "conventional_war",
                    "geographic_scope": {"primary_theaters": ["Test"], "region": "Test"},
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
            total_steps=2,
            outcome_summary={"tension_level": 70},
            llm_provider="test/mock",
        )
        db.add(run)
        db.flush()

        # Step 1: force position and supply line
        fp1 = ForcePosition(
            run_id=run.id,
            step_number=1,
            country_id=country.id,
            unit_type="navy",
            label="5th Fleet",
            latitude=25.0,
            longitude=55.0,
            strength=0.8,
            status="deployed",
            data={"vessels": 12},
        )
        sl1 = SupplyLine(
            run_id=run.id,
            step_number=1,
            country_id=country.id,
            from_lat=25.0,
            from_lng=55.0,
            to_lat=26.5,
            to_lng=56.2,
            label="Persian Gulf Supply Route",
            route_type="sea",
            status="active",
            data={"capacity": "high"},
        )
        db.add_all([fp1, sl1])

        # Step 2: force position moves, add air defense zone
        fp2 = ForcePosition(
            run_id=run.id,
            step_number=2,
            country_id=country.id,
            unit_type="navy",
            label="5th Fleet",
            latitude=25.5,
            longitude=55.5,
            strength=0.75,
            status="moving",
            data={"vessels": 12},
        )
        adz1 = AirDefenseZone(
            run_id=run.id,
            step_number=2,
            country_id=country.id,
            center_lat=25.5,
            center_lng=55.5,
            radius_km=200.0,
            system_name="S-400",
            status="active",
            data={"batteries": 4},
        )
        db.add_all([fp2, adz1])
        db.commit()

        return str(run.id), str(country.id)
    finally:
        db.close()


def test_get_all_layers_grouped_by_step(auth_user):
    run_id, country_id = _create_layer_fixture(auth_user["user_id"])

    response = client.get(
        f"/api/runs/{run_id}/layers", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()

    # Should have 2 steps
    assert len(data) == 2
    assert data[0]["step_number"] == 1
    assert data[1]["step_number"] == 2

    # Step 1: 1 force position, 1 supply line, 0 air defense zones
    assert len(data[0]["force_positions"]) == 1
    assert data[0]["force_positions"][0]["label"] == "5th Fleet"
    assert data[0]["force_positions"][0]["unit_type"] == "navy"
    assert data[0]["force_positions"][0]["country_id"] == country_id
    assert len(data[0]["supply_lines"]) == 1
    assert data[0]["supply_lines"][0]["route_type"] == "sea"
    assert len(data[0]["air_defense_zones"]) == 0

    # Step 2: 1 force position, 0 supply lines, 1 air defense zone
    assert len(data[1]["force_positions"]) == 1
    assert data[1]["force_positions"][0]["status"] == "moving"
    assert len(data[1]["supply_lines"]) == 0
    assert len(data[1]["air_defense_zones"]) == 1
    assert data[1]["air_defense_zones"][0]["system_name"] == "S-400"


def test_get_layers_by_step(auth_user):
    run_id, _ = _create_layer_fixture(auth_user["user_id"])

    response = client.get(
        f"/api/runs/{run_id}/layers/1", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()
    assert data["step_number"] == 1
    assert len(data["force_positions"]) == 1
    assert len(data["supply_lines"]) == 1
    assert len(data["air_defense_zones"]) == 0


def test_get_layers_nonexistent_run(auth_user):
    fake_id = "00000000-0000-0000-0000-000000000000"
    response = client.get(
        f"/api/runs/{fake_id}/layers", headers=auth_user["headers"]
    )
    assert response.status_code == 404


def test_get_layers_empty_step(auth_user):
    run_id, _ = _create_layer_fixture(auth_user["user_id"])

    response = client.get(
        f"/api/runs/{run_id}/layers/999", headers=auth_user["headers"]
    )

    assert response.status_code == 200
    data = response.json()
    assert data["step_number"] == 999
    assert len(data["force_positions"]) == 0
    assert len(data["supply_lines"]) == 0
    assert len(data["air_defense_zones"]) == 0
