import pytest
from unittest.mock import patch

from app.models.knowledge import ScenarioPack
from app.services.scenario_pack_runtime import (
    ScenarioPackError,
    format_pack_constraints_context,
    resolve_scenario_config,
    validate_pack_metadata,
)
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


def _metadata():
    return {
        "sources": [{"id": "source-1"}],
        "triggers": [{
            "id": "test-trigger",
            "title": "Test trigger",
            "summary": "A cited test trigger.",
            "source_ids": ["source-1"],
        }],
        "escalation_overlay": {
            "rungs": [
                {"level": 1, "source_ids": ["source-1"], "allowed_domains": ["land", "diplomacy"]},
                {"level": 2, "source_ids": ["source-1"], "allowed_domains": ["land", "diplomacy"]},
            ],
            "legal_transitions": {"1": [1, 2], "2": [1, 2]},
            "nuclear_threshold": 2,
        },
        "constraints": {
            "permitted_domains": ["land", "diplomacy"],
            "capability_limits": [{
                "id": "no-orbital-strikes",
                "description": "This pack does not model orbital attacks.",
                "prohibited_terms": ["orbital strike", "anti-satellite"],
            }],
        },
    }


def test_pack_metadata_rejects_missing_selectable_cited_trigger():
    metadata = _metadata()
    metadata.pop("triggers")
    with pytest.raises(ScenarioPackError, match="selectable trigger"):
        validate_pack_metadata(metadata)


def test_pack_metadata_rejects_trigger_without_cited_source():
    metadata = _metadata()
    metadata["triggers"][0]["source_ids"] = []
    with pytest.raises(ScenarioPackError, match="triggers must have cited sources"):
        validate_pack_metadata(metadata)


def test_pack_metadata_rejects_invalid_capability_limit_contract():
    metadata = _metadata()
    metadata["constraints"]["capability_limits"][0]["prohibited_terms"] = []

    with pytest.raises(ScenarioPackError, match="prohibited_terms"):
        validate_pack_metadata(metadata)


def test_pack_metadata_requires_nonempty_rung_domains_inside_pack_limits():
    metadata = _metadata()
    metadata["escalation_overlay"]["rungs"][0].pop("allowed_domains")

    with pytest.raises(ScenarioPackError, match="allowed_domains"):
        validate_pack_metadata(metadata)

    metadata["escalation_overlay"]["rungs"][0]["allowed_domains"] = []
    with pytest.raises(ScenarioPackError, match="allowed_domains"):
        validate_pack_metadata(metadata)


def test_curated_pack_lookup_loads_server_authored_overlay(db):
    db.add(ScenarioPack(
        slug="test-pack", version=1, title="Test", source="curated",
        status="published", metadata_json=_metadata(),
    ))
    db.commit()

    config, pack = resolve_scenario_config(
        db,
        {"scenario_pack": {"slug": "test-pack", "version": 1}, "escalation_overlay": {"rungs": []}},
    )

    assert pack is not None
    assert (pack.slug, pack.version) == ("test-pack", 1)
    assert config["escalation_overlay"] == _metadata()["escalation_overlay"]
    assert config["scenario_pack_constraints"] == _metadata()["constraints"]
    assert "Permitted domains: land, diplomacy" in format_pack_constraints_context(config)


def test_curated_pack_rejects_unknown_source_in_overlay(db):
    metadata = _metadata()
    metadata["escalation_overlay"]["rungs"][0]["source_ids"] = ["missing"]
    db.add(ScenarioPack(
        slug="invalid-pack", version=1, title="Invalid", source="curated",
        status="published", metadata_json=metadata,
    ))
    db.commit()

    with pytest.raises(ScenarioPackError, match="unknown source"):
        resolve_scenario_config(db, {"scenario_pack": {"slug": "invalid-pack", "version": 1}})


def test_start_and_resolve_load_pack_and_persist_its_reference(client_db, db, auth_user):
    db.add(ScenarioPack(
        slug="test-pack", version=1, title="Test", source="curated",
        status="published", metadata_json=_metadata(),
    ))
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    snapshot = dict(scenario.world_state_snapshot)
    config = dict(snapshot["_scenario_config"])
    config["scenario_pack"] = {"slug": "test-pack", "version": 1}
    snapshot["_scenario_config"] = config
    scenario.world_state_snapshot = snapshot
    db.commit()

    opening = MOCK_SCENE_TURN_1 | {"escalation_level": 1}
    resolved = _mock_scene_turn_2() | {"escalation_level": 2}
    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.side_effect = [opening, resolved]
        start = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        session_id = start.json()["session_id"]
        decide = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert decide.status_code == 200, decide.text
    assert decide.json()["escalation_level"] == 2
    from app.models.game_session import GameSession
    session = db.get(GameSession, session_id)
    assert (session.scenario_pack_slug, session.scenario_pack_version) == ("test-pack", 1)
