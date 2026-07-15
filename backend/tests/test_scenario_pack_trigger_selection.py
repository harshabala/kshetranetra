from unittest.mock import patch

from app.models.game_session import GameSession
from app.seed.seed_loader import seed_scenario_packs
from tests.test_wargame import MOCK_SCENE_TURN_1


def test_published_pack_exposes_cited_trigger_choices_and_start_uses_selected_trigger(
    client_db, db, auth_user
):
    seed_scenario_packs(db)

    catalog = client_db.get("/api/wargame/presets")
    preset = next(item for item in catalog.json()["presets"] if item["id"] == "ind-chn")
    selected = next(trigger for trigger in preset["triggers"] if trigger["id"] == "airspace-alert")
    assert selected["citations"]

    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.return_value = MOCK_SCENE_TURN_1 | {"escalation_level": 4}
        start = client_db.post(
            "/api/wargame/start",
            json={
                "preset_id": "ind-chn",
                "trigger_id": "airspace-alert",
                "player_side": "IND",
            },
            headers=auth_user["headers"],
        )

    assert start.status_code == 200, start.text
    assert start.json()["turn"]["trigger"]["id"] == "airspace-alert"
    session = db.get(GameSession, start.json()["session_id"])
    assert session.scenario_pack_slug == "ind-chn"


def test_published_pack_rejects_trigger_not_authored_by_that_pack(client_db, db, auth_user):
    seed_scenario_packs(db)

    start = client_db.post(
        "/api/wargame/start",
        json={
            "preset_id": "ind-chn",
            "trigger_id": "not-authored",
            "player_side": "IND",
        },
        headers=auth_user["headers"],
    )

    assert start.status_code == 400
    assert "trigger" in start.json()["detail"].lower()


def test_branch_preserves_curated_pack_reference(client_db, db, auth_user):
    seed_scenario_packs(db)
    with patch("app.services.wargame_llm_client.create_llm_adapter") as adapter:
        adapter.return_value.complete.return_value = MOCK_SCENE_TURN_1 | {"escalation_level": 4}
        start = client_db.post(
            "/api/wargame/start",
            json={"preset_id": "ind-chn", "trigger_id": "cyber-disruption", "player_side": "IND"},
            headers=auth_user["headers"],
        )

    assert start.status_code == 200, start.text
    session_id = start.json()["session_id"]
    turns = client_db.get(f"/api/wargame/{session_id}/turns", headers=auth_user["headers"]).json()["turns"]
    branch = client_db.post(
        f"/api/wargame/{session_id}/branch",
        json={"turn_id": turns[0]["id"]},
        headers=auth_user["headers"],
    )

    assert branch.status_code == 200, branch.text
    copied = branch.json()["session"]
    assert copied["scenario_pack_slug"] == "ind-chn"
    assert copied["scenario_pack_version"] == 1
