from unittest.mock import patch

from app.services.wargame_presets import (
    get_wargame_preset,
    list_wargame_preset_summaries,
    load_scenario_context,
)
from tests.test_wargame import MOCK_SCENE_TURN_1


def test_list_wargame_presets():
    presets = list_wargame_preset_summaries()
    assert len(presets) >= 7
    errant = next((p for p in presets if p.id == "errant-missile"), None)
    assert errant is not None
    assert errant.default_side == "IND"
    assert "IND" in errant.sides
    assert "PAK" in errant.sides


def test_get_wargame_preset_has_scenario_config():
    preset = get_wargame_preset("errant-missile")
    assert preset is not None
    config = preset["scenario_config"]
    assert config["valid"] is True
    assert config["scenario_title"] == "Errant Missile"
    iso_codes = {c["iso_code"] for c in config["countries"]}
    assert iso_codes == {"IND", "PAK"}
    hidden = preset.get("hidden_objective")
    assert hidden is not None
    assert hidden["id"] == "de-escalate-no-nuclear"


def test_load_scenario_context_errant_missile():
    context = load_scenario_context("errant-missile")
    assert "BrahMos" in context
    assert "March 2022" in context


def test_start_wargame_with_preset_skips_parser(client_db, auth_user):
    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = MOCK_SCENE_TURN_1
        with patch("app.services.scenario_parser.create_llm_adapter") as MockParser:
            response = client_db.post(
                "/api/wargame/start",
                json={"preset_id": "errant-missile", "player_side": "IND"},
                headers=auth_user["headers"],
            )
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["turn"]["turn"] == 1
    assert data["session"]["title"] == "ERRANT MISSILE"
    assert data["session"]["scenario_id"] is None
    MockParser.return_value.complete.assert_not_called()


def test_wargame_presets_endpoint(client_db):
    response = client_db.get("/api/wargame/presets")
    assert response.status_code == 200
    presets = response.json()["presets"]
    assert any(p["id"] == "kashmir-flashpoint" for p in presets)


def test_start_rejects_multiple_sources(client_db, auth_user):
    response = client_db.post(
        "/api/wargame/start",
        json={
            "preset_id": "errant-missile",
            "prompt": "also a prompt",
            "player_side": "IND",
        },
        headers=auth_user["headers"],
    )
    assert response.status_code == 400