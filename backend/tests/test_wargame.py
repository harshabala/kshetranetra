import uuid
from unittest.mock import patch

import pytest
from pydantic import ValidationError

from app.models.game_session import GameSession, GameTurn
from app.models.scenario import Scenario
from app.schemas.wargame import Scene
from app.services.wargame_master import WargameMaster
from tests.conftest import auth_headers_for_token, ensure_user


SCENARIO_CONFIG = {
    "valid": True,
    "countries": [
        {"iso_code": "IND", "role": "defender", "name": "India"},
        {"iso_code": "PAK", "role": "aggressor", "name": "Pakistan"},
    ],
    "trigger_event": "BrahMos missile accidentally lands in Pakistan",
    "conflict_type": "border_crisis",
    "geographic_scope": {
        "primary_theaters": ["Punjab_border", "LoC"],
        "region": "South_Asia",
    },
    "implied_alliances": [],
    "time_horizon_days": 14,
    "time_resolution": "day",
}

WORLD_STATE = {
    "as_of": "2026-06-08T00:00:00+00:00",
    "actors": [
        {
            "country": {"iso_code": "IND", "name": "India"},
            "role": "defender",
            "forces": [],
        },
        {
            "country": {"iso_code": "PAK", "name": "Pakistan"},
            "role": "aggressor",
            "forces": [],
        },
    ],
    "relationships": [],
    "geography": {},
    "recent_context": "Accidental missile incident.",
}

MOCK_SCENE_TURN_1 = {
    "turn": 1,
    "sim_time": "Day 0, 0312",
    "situation": "A BrahMos missile lands in Pakistan. Your government scrambles to explain.",
    "map": {
        "focus_region": "Punjab border / LoC",
        "highlights": [
            {
                "region": "Sialkot sector",
                "coords": [32.49, 74.53],
                "intensity": "high",
                "label": "PAF scrambles",
                "why": "Response to the incident",
            }
        ],
    },
    "active_domains": ["land", "air", "diplomacy"],
    "escalation_level": 4,
    "forces_status": {
        "IND": {"readiness": 0.75, "losses": [], "notable": "Strike Corps on alert"},
        "PAK": {"readiness": 0.80, "losses": [], "notable": "PAF at readiness"},
    },
    "choices": [
        {
            "id": "c1",
            "label": "Issue public apology",
            "domain": "diplomacy",
            "risk": "low",
            "description": "De-escalate immediately",
        },
        {
            "id": "c2",
            "label": "Raise air-defense readiness",
            "domain": "air",
            "risk": "medium",
            "description": "Defensive posture nationwide",
        },
        {
            "id": "c3",
            "label": "Pre-position strike corps",
            "domain": "land",
            "risk": "high",
            "description": "Show force at the border",
        },
    ],
    "allow_freetext": True,
    "outcome": None,
    "score_delta": 0,
    "visuals": {
        "loading_brief": {
            "text": "Pakistan weighs its response as both air forces go to alert.",
            "image_prompt_hint": "diagrammatic map of Punjab border",
        },
        "image_requests": [
            {
                "slot": "hero",
                "type": "satellite",
                "prompt_hint": "night satellite view near Sialkot",
            }
        ],
    },
    "video_prompt": "Breaking news: missile incident on the India-Pakistan border.",
}


def _mock_scene_turn_2():
    scene = dict(MOCK_SCENE_TURN_1)
    scene.update(
        {
            "turn": 2,
            "sim_time": "Day 0, 0900",
            "situation": "Pakistan demands an explanation while PAF patrols intensify.",
            "escalation_level": 5,
            "score_delta": 5,
            "choices": [
                {
                    "id": "c1",
                    "label": "Activate hotline",
                    "domain": "diplomacy",
                    "risk": "low",
                    "description": "Direct de-escalation channel",
                },
                {
                    "id": "c2",
                    "label": "Scramble CAP",
                    "domain": "air",
                    "risk": "medium",
                    "description": "Defensive air patrols",
                },
                {
                    "id": "c3",
                    "label": "Mobilize reserves",
                    "domain": "land",
                    "risk": "high",
                    "description": "Border reinforcement",
                },
            ],
            "visuals": {
                "loading_brief": {
                    "text": "Both sides brace for the next move.",
                    "image_prompt_hint": "tense border map with air defense rings",
                },
                "image_requests": [
                    {
                        "slot": "hero",
                        "type": "newsroom",
                        "prompt_hint": "breaking news desk South Asia crisis",
                    }
                ],
            },
        }
    )
    return scene


def _create_ready_scenario(db, user_id):
    scenario = Scenario(
        prompt_text="BrahMos misfire India Pakistan",
        status="ready",
        user_id=user_id,
        world_state_snapshot={
            **WORLD_STATE,
            "_scenario_config": SCENARIO_CONFIG,
        },
    )
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    return scenario


def test_scene_schema_validation():
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    assert scene.turn == 1
    assert scene.map.highlights[0].coords == [32.49, 74.53]
    assert scene.escalation_level == 4

    with pytest.raises(ValidationError):
        Scene.model_validate({**MOCK_SCENE_TURN_1, "escalation_level": 17})


def test_wargame_master_retries_invalid_llm_output(db):
    user_id = ensure_user(db)
    session = GameSession(
        user_id=user_id,
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=0,
    )
    db.add(session)
    db.flush()

    invalid = {"turn": 1, "situation": "missing required fields"}

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [invalid, MOCK_SCENE_TURN_1]
        master = WargameMaster()
        scene = master.start_game(
            db,
            scenario_config=SCENARIO_CONFIG,
            world_state=WORLD_STATE,
            player_side="IND",
            session=session,
        )

    assert scene.turn == 1
    assert MockAdapter.return_value.complete.call_count == 2

    turns = db.query(GameTurn).filter(GameTurn.session_id == session.id).all()
    assert len(turns) == 1
    assert turns[0].turn_number == 1


def test_start_and_decide_loop(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2 = _mock_scene_turn_2()

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2]

        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        start_data = start_resp.json()
        session_id = start_data["session_id"]
        assert start_data["turn"]["turn"] == 1
        assert start_data["session"]["player_side"] == "IND"
        assert start_data["session"]["current_turn"] == 1

        decide_resp = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1"},
            headers=auth_user["headers"],
        )
        assert decide_resp.status_code == 200, decide_resp.text
        decide_data = decide_resp.json()
        assert decide_data["turn"] == 2
        assert decide_data["escalation_level"] == 5

    detail_resp = client_db.get(
        f"/api/wargame/{session_id}",
        headers=auth_user["headers"],
    )
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert detail["session"]["current_turn"] == 2
    assert detail["current_turn"]["turn"] == 2

    turns_resp = client_db.get(
        f"/api/wargame/{session_id}/turns",
        headers=auth_user["headers"],
    )
    assert turns_resp.status_code == 200
    turns = turns_resp.json()["turns"]
    assert len(turns) == 2
    assert turns[0]["turn_number"] == 1
    assert turns[1]["player_decision"].startswith("choice:c1")


def test_start_requires_auth(client_db, db):
    owner_id = uuid.uuid4()
    scenario = _create_ready_scenario(db, owner_id)
    client_db.cookies.clear()
    response = client_db.post(
        "/api/wargame/start",
        json={"scenario_id": str(scenario.id), "player_side": "IND"},
    )
    assert response.status_code == 401


def test_wargame_ownership_enforced(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = MOCK_SCENE_TURN_1
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
    session_id = start_resp.json()["session_id"]

    other = client_db.post(
        "/api/auth/register",
        json={
            "email": f"other-{uuid.uuid4().hex[:8]}@example.com",
            "password": "testpassword123",
            "accept_terms": True,
        },
    ).json()
    other_headers = auth_headers_for_token(other["access_token"])

    forbidden = client_db.get(
        f"/api/wargame/{session_id}",
        headers=other_headers,
    )
    assert forbidden.status_code == 403


def test_start_with_prompt(client_db, auth_user):
    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockWargameAdapter:
        with patch("app.services.scenario_parser.create_llm_adapter") as MockParserAdapter:
            MockParserAdapter.return_value.complete.return_value = SCENARIO_CONFIG
            MockWargameAdapter.return_value.complete.return_value = MOCK_SCENE_TURN_1

            response = client_db.post(
                "/api/wargame/start",
                json={
                    "prompt": "BrahMos accidentally lands in Pakistan",
                    "player_side": "IND",
                },
                headers=auth_user["headers"],
            )

    assert response.status_code == 200, response.text
    data = response.json()
    assert data["turn"]["turn"] == 1
    assert data["session"]["scenario_id"] is None


def test_wargame_context_builds_compact_summary(db):
    from app.services.wargame_context import build_wargame_context

    context = build_wargame_context(db, ["IND", "PAK"], max_chars=4000)
    assert "IND" in context
    assert "PAK" in context
    assert "air:" in context
    assert "nuclear:" in context


def test_geography_context_includes_real_coords():
    from app.services.wargame_context import (
        ESCALATION_THRESHOLDS,
        build_geography_context,
        infer_scenario_domains,
        resolve_highlight_coords,
    )

    geo = build_geography_context(SCENARIO_CONFIG, WORLD_STATE)
    assert "32.4900" in geo or "32.49" in geo
    assert "India-Pakistan" in geo or "Punjab" in geo

    coords = resolve_highlight_coords("Sialkot sector", SCENARIO_CONFIG, WORLD_STATE)
    assert coords[0] > 30
    assert 70 < coords[1] < 80

    domains = infer_scenario_domains(
        SCENARIO_CONFIG,
        active_domains=["cyber"],
        escalation_level=4,
    )
    assert "land" in domains
    assert "air" in domains
    assert len(domains) <= 4

    assert 8 in ESCALATION_THRESHOLDS
    assert "nuclear" in ESCALATION_THRESHOLDS[8].lower()


def _mock_scene_with_outcome(outcome: str = "victory", *, score_delta: int = 15):
    scene = dict(MOCK_SCENE_TURN_1)
    scene.update(
        {
            "turn": 2,
            "outcome": outcome,
            "score_delta": score_delta,
            "choices": [],
            "situation": "Crisis resolved through decisive diplomacy.",
        }
    )
    return scene


def test_completing_wargame_persists_session_outcome(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    turn_2 = _mock_scene_with_outcome("victory", score_delta=15)

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = [MOCK_SCENE_TURN_1, turn_2]
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        session_id = start_resp.json()["session_id"]

        decide_resp = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1"},
            headers=auth_user["headers"],
        )
        assert decide_resp.status_code == 200, decide_resp.text
        assert decide_resp.json()["outcome"] == "victory"

    detail_resp = client_db.get(
        f"/api/wargame/{session_id}",
        headers=auth_user["headers"],
    )
    assert detail_resp.status_code == 200
    session = detail_resp.json()["session"]
    assert session["status"] == "complete"
    assert session["outcome"] == "victory"
    assert session["final_score"] == 15

    list_resp = client_db.get(
        "/api/wargame/sessions",
        headers=auth_user["headers"],
    )
    assert list_resp.status_code == 200
    summary = list_resp.json()["sessions"][0]
    assert summary["outcome"] == "victory"
    assert summary["final_score"] == 15

    db_session = db.query(GameSession).filter(GameSession.id == session_id).one()
    assert db_session.outcome == "victory"
    assert db_session.final_score == 15


def test_wargame_master_enriches_invalid_highlight_coords(db):
    user_id = ensure_user(db)
    session = GameSession(
        user_id=user_id,
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=0,
    )
    db.add(session)
    db.flush()

    invalid_coords_scene = {
        **MOCK_SCENE_TURN_1,
        "map": {
            **MOCK_SCENE_TURN_1["map"],
            "highlights": [
                {
                    **MOCK_SCENE_TURN_1["map"]["highlights"][0],
                    "coords": [0, 0],
                }
            ],
        },
        "active_domains": ["cyber"],
    }

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = invalid_coords_scene
        master = WargameMaster()
        scene = master.start_game(
            db,
            scenario_config=SCENARIO_CONFIG,
            world_state=WORLD_STATE,
            player_side="IND",
            session=session,
        )

    assert scene.map.highlights[0].coords != [0, 0]
    assert "land" in scene.active_domains
    assert "air" in scene.active_domains
