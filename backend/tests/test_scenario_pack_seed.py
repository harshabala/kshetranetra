import json
from copy import deepcopy
from unittest.mock import patch

from app.models.game_session import GameSession, GameTurn
from app.models.knowledge import (
    CausalRule,
    KnowledgeEntity,
    ScenarioLadderState,
    ScenarioPack,
    ScenarioPackSource,
    ScenarioTrigger,
)
from app.seed.seed_loader import seed_scenario_pack_file, seed_scenario_packs
from app.services.wargame_presets import get_wargame_preset, list_wargame_preset_summaries
from app.services.wargame_telemetry import set_telemetry_file
from tests.test_wargame import (
    MOCK_SCENE_TURN_1,
    _create_ready_scenario,
    _mock_scene_turn_2,
)


def test_seed_scenario_packs_imports_ind_chn_idempotently_with_cited_artifacts(db):
    assert seed_scenario_packs(db) == 2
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


def test_seeded_errant_missile_is_a_published_versioned_pack(db):
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="errant-missile", version=1).one()
    assert pack.status == "published"
    assert pack.metadata_json["launch"]["sides"] == ["IND", "PAK"]
    assert pack.metadata_json["learning_check"]["correct_answer_id"] == "verify-and-communicate"


def test_seeded_errant_missile_preset_prefers_authored_pack_launch(db):
    seed_scenario_packs(db)
    preset = get_wargame_preset("errant-missile", db)
    assert preset["curation"]["pack_version"] == 1
    assert preset["triggers"][0].id == "errant-brahmos-impact"
    assert preset["scenario_config"]["scenario_pack"] == {"slug": "errant-missile", "version": 1}
    assert preset["scenario_config"]["countries"][0]["iso_code"] == "IND"


def test_errant_missile_preset_launches_through_its_published_pack(client_db, db, auth_user, tmp_path):
    seed_scenario_packs(db)
    set_telemetry_file(tmp_path / "telemetry.jsonl")

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter, patch(
        "app.routers.wargame.enqueue_scene_images", return_value="test-image-job"
    ):
        adapter.return_value.complete.return_value = MOCK_SCENE_TURN_1 | {"escalation_level": 4}
        start = client_db.post(
            "/api/wargame/start",
            json={"preset_id": "errant-missile", "player_side": "IND"},
            headers=auth_user["headers"],
        )

    assert start.status_code == 200, start.text
    session = db.get(GameSession, start.json()["session_id"])
    assert (session.scenario_pack_slug, session.scenario_pack_version) == ("errant-missile", 1)
    assert start.json()["turn"]["scenario_pack"] == {"slug": "errant-missile", "version": 1}
    assert start.json()["turn"]["trigger"]["id"] == "errant-brahmos-impact"
    opening = db.query(GameTurn).filter_by(session_id=session.id, turn_number=1).one()
    snapshot = opening.resolved_state
    assert {country["iso_code"] for country in snapshot["scenario_config"]["countries"]} == {"IND", "PAK"}
    assert snapshot["scenario_config"]["geographic_scope"]["primary_theaters"] == ["punjab_border", "loc"]
    assert snapshot["world_state"]["geography"]


def test_errant_missile_sources_use_authoritative_incident_references(db):
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="errant-missile", version=1).one()
    sources = {source["id"]: source for source in pack.metadata_json["sources"]}
    assert sources["pib-brahmos-2022"]["title"] == "Statement on accidental firing of missile"
    assert sources["pib-brahmos-2022"]["url"].endswith("PRID=1805148")
    assert sources["brahmos-official"]["title"] == "BrahMos Supersonic Cruise Missile"
    assert sources["brahmos-official"]["url"] == "https://www.brahmos.com/"
    assert sources["crs-kashmir-2024"]["title"] == "Kashmir: Background, Recent Developments, and U.S. Policy"
    assert sources["crs-kashmir-2024"]["url"] == "https://www.congress.gov/crs_external_products/R/PDF/R45877/R45877.6.pdf"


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


def test_ind_chn_curated_flow_completes_eight_mocked_turns_with_bound_mechanics(client_db, db, auth_user):
    """The reusable pack must retain Red/White mechanics throughout a full short game."""
    seed_scenario_packs(db)
    scenes = []
    for turn in range(1, 9):
        scene = deepcopy(MOCK_SCENE_TURN_1)
        scene.update({"turn": turn, "sim_time": f"Day {turn}, 0600", "escalation_level": 4})
        scenes.append(scene)

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.side_effect = scenes
        start = client_db.post(
            "/api/wargame/start", json={"preset_id": "ind-chn", "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        session_id = start.json()["session_id"]
        current = start.json()["turn"]
        for acting_turn in range(1, 8):
            assert current["red_commander_plan"] is not None
            assert current["adjudication"] is not None
            response = client_db.post(
                f"/api/wargame/{session_id}/decide",
                json={"choice_id": "c1", "acting_turn": acting_turn},
                headers=auth_user["headers"],
            )
            assert response.status_code == 200, response.text
            current = response.json()

    assert current["turn"] == 8
    assert current["adjudication"]["success_probability"] >= 0
    assert adapter.return_value.complete.call_count == 8
    persisted = (
        db.query(GameTurn)
        .filter_by(session_id=session_id)
        .order_by(GameTurn.turn_number)
        .all()
    )
    assert [turn.turn_number for turn in persisted] == list(range(1, 9))
    assert all(turn.scene["outcome"] is None for turn in persisted)
    assert all(turn.parent_turn_id == persisted[index - 1].id for index, turn in enumerate(persisted[1:], 1))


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
        assert started_scene["ladder_state"]["off_ramps"] == ["local disengagement"]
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
    assert resolved_scene["ladder_state"]["off_ramps"] == ["verification mission"]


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


def test_ind_chn_rejects_air_freetext_outside_current_rung_before_calling_resolver(
    client_db, db, auth_user,
):
    """A curated rung boundary is enforced before an order reaches the LLM."""
    seed_scenario_packs(db)

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.return_value = MOCK_SCENE_TURN_1 | {"escalation_level": 4}
        start = client_db.post(
            "/api/wargame/start",
            json={"preset_id": "ind-chn", "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        session_id = start.json()["session_id"]
        opening = db.query(GameTurn).filter_by(session_id=session_id, turn_number=1).one()
        opening_scene = dict(opening.scene)
        opening_scene["escalation_level"] = 2  # Rung 2 permits land and diplomacy only.
        opening.scene = opening_scene
        db.commit()

        rejected = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"freetext": "Conduct an air strike", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert rejected.status_code == 400
    assert "not allowed at escalation rung 2" in rejected.json()["detail"]
    assert adapter.return_value.complete.call_count == 1


def test_active_session_uses_turn_one_pack_snapshot_after_pack_metadata_changes(client_db, db, auth_user):
    """A published pack is versioned input, not mutable state for an active game."""
    seed_scenario_packs(db)
    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.side_effect = [
            MOCK_SCENE_TURN_1 | {"escalation_level": 4},
            _mock_scene_turn_2() | {"escalation_level": 5},
        ]
        start = client_db.post(
            "/api/wargame/start", json={"preset_id": "ind-chn", "player_side": "IND"}, headers=auth_user["headers"],
        )
        assert start.status_code == 200, start.text
        opening = db.query(GameTurn).filter_by(session_id=start.json()["session_id"], turn_number=1).one()
        assert opening.resolved_state["scenario_config"]["_scenario_pack_metadata_snapshot"]["metadata"]["triggers"]

        pack = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
        changed = deepcopy(pack.metadata_json)
        changed["triggers"] = []  # A later erroneous edit must not alter this session's replay input.
        pack.metadata_json = changed
        db.commit()

        resolved = client_db.post(
            f"/api/wargame/{start.json()['session_id']}/decide",
            json={"choice_id": "c1", "acting_turn": 1}, headers=auth_user["headers"],
        )

    assert resolved.status_code == 200, resolved.text
    assert resolved.json()["trigger"]["id"] == "patrol-contact"


def test_publishing_new_version_retires_old_current_pack_and_catalog_launches_v2(db, tmp_path):
    """The catalog has one deterministic current version per scenario slug."""
    source = next((__import__("pathlib").Path(__file__).parents[1] / "app" / "seed" / "knowledge").glob("ind-chn*.json"))
    v1 = json.loads(source.read_text())
    v1["slug"] = "versioned-pack"
    v1["id"] = "versioned-pack"
    v1["title"] = "Versioned Pack v1"
    v1["version"] = 1
    v1_path = tmp_path / "versioned-v1.json"
    v1_path.write_text(json.dumps(v1))
    assert seed_scenario_pack_file(db, v1_path) == 1

    v2 = deepcopy(v1)
    v2["title"] = "Versioned Pack v2"
    v2["version"] = 2
    v2_path = tmp_path / "versioned-v2.json"
    v2_path.write_text(json.dumps(v2))
    assert seed_scenario_pack_file(db, v2_path) == 1

    packs = db.query(ScenarioPack).filter_by(slug="versioned-pack").order_by(ScenarioPack.version).all()
    assert [(pack.version, pack.is_current) for pack in packs] == [(1, False), (2, True)]
    assert get_wargame_preset("versioned-pack", db)["scenario_config"]["scenario_pack"] == {"slug": "versioned-pack", "version": 2}
    assert [item.id for item in list_wargame_preset_summaries(db) if item.id == "versioned-pack"] == ["versioned-pack"]


def test_catalog_hides_published_pack_with_incomplete_metadata(db):
    seed_scenario_packs(db)
    pack = db.query(ScenarioPack).filter_by(slug="ind-chn", version=1).one()
    invalid = deepcopy(pack.metadata_json)
    invalid["sources"] = []
    pack.metadata_json = invalid
    db.commit()

    assert get_wargame_preset("ind-chn", db) is None
    assert "ind-chn" not in [item.id for item in list_wargame_preset_summaries(db)]
