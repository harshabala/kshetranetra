from unittest.mock import patch

from app.models.game_session import GameSession
from app.models.knowledge import (
    CausalRule,
    KnowledgeEntity,
    ScenarioLadderState,
    ScenarioPack,
    ScenarioPackSource,
    ScenarioTrigger,
)
from app.seed.seed_loader import seed_scenario_packs
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


def test_seed_scenario_packs_imports_ind_chn_idempotently_with_cited_artifacts(db):
    assert seed_scenario_packs(db) == 1
    assert seed_scenario_packs(db) == 0

    pack = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    assert pack.status == "published"
    assert len(db.query(ScenarioPackSource).filter_by(pack_id=pack.id).all()) == 3
    assert len(db.query(KnowledgeEntity).filter_by(pack_id=pack.id).all()) == 8
    assert len(db.query(ScenarioTrigger).filter_by(pack_id=pack.id).all()) == 5
    assert len(db.query(CausalRule).filter_by(pack_id=pack.id).all()) == 3
    ladder = db.query(ScenarioLadderState).filter_by(pack_id=pack.id).all()
    assert len(ladder) == 16
    assert all(state.sources for state in ladder)
    assert pack.metadata_json["constraints"]["permitted_domains"] == ["land", "air", "cyber", "diplomacy", "economic", "nuclear"]
    authored_domains = {
        rung["level"]: rung["allowed_domains"]
        for rung in pack.metadata_json["escalation_overlay"]["rungs"]
    }
    assert {state.rung: state.allowed_domains for state in ladder} == authored_domains


def test_imported_ind_chn_pack_starts_and_resolves_through_generic_runtime(client_db, db, auth_user):
    seed_scenario_packs(db)
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    snapshot = dict(scenario.world_state_snapshot)
    config = dict(snapshot["_scenario_config"])
    config["scenario_pack"] = {"slug": "ind-chn", "version": 1}
    snapshot["_scenario_config"] = config
    scenario.world_state_snapshot = snapshot
    db.commit()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.side_effect = [
            MOCK_SCENE_TURN_1 | {"escalation_level": 4},
            _mock_scene_turn_2() | {"escalation_level": 5},
        ]
        start = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        session_id = start.json()["session_id"]
        resolve = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resolve.status_code == 200, resolve.text
    session = db.get(GameSession, session_id)
    assert (session.scenario_pack_slug, session.scenario_pack_version) == ("ind-chn", 1)


def test_published_pack_is_discoverable_and_launches_with_trusted_scene_provenance(client_db, db, auth_user):
    """A seeded pack must be playable without modifying a user scenario snapshot."""
    seed_scenario_packs(db)

    catalog = client_db.get("/api/wargame/presets")
    assert catalog.status_code == 200
    published = next(item for item in catalog.json()["presets"] if item["id"] == "ind-chn")
    assert published["default_side"] == "IND"

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.side_effect = [
            MOCK_SCENE_TURN_1 | {"escalation_level": 4},
            _mock_scene_turn_2() | {"escalation_level": 5},
        ]
        start = client_db.post(
            "/api/wargame/start",
            json={"preset_id": "ind-chn", "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        started_scene = start.json()["turn"]
        assert started_scene["scenario_pack"] == {"slug": "ind-chn", "version": 1}
        assert started_scene["trigger"]["id"] == "patrol-contact"
        assert started_scene["trigger"]["citations"]
        assert started_scene["ladder_state"]["rung"] == 4
        assert started_scene["ladder_state"]["citations"]

        resolved = client_db.post(
            f"/api/wargame/{start.json()['session_id']}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resolved.status_code == 200, resolved.text
    resolved_scene = resolved.json()
    assert resolved_scene["scenario_pack"] == {"slug": "ind-chn", "version": 1}
    assert resolved_scene["trigger"]["id"] == "patrol-contact"
    assert resolved_scene["ladder_state"]["rung"] == 5


def test_ind_chn_rejects_unsupported_freetext_before_calling_the_resolver(client_db, db, auth_user):
    seed_scenario_packs(db)

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.return_value = MOCK_SCENE_TURN_1 | {"escalation_level": 4}
        start = client_db.post(
            "/api/wargame/start",
            json={"preset_id": "ind-chn", "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        rejected = client_db.post(
            f"/api/wargame/{start.json()['session_id']}/decide",
            json={"freetext": "Launch an anti-satellite attack", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert rejected.status_code == 400
    assert "not supported by this curated scenario" in rejected.json()["detail"]
    assert adapter.return_value.complete.call_count == 1
