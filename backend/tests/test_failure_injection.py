import json
import litellm
import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient

from app.main import app
from app.models.game_session import GameSession
from app.schemas.wargame import Scene
from tests.conftest import ensure_user
from tests.test_wargame import SCENARIO_CONFIG, WORLD_STATE, _create_ready_scenario

client = TestClient(app)

@pytest.fixture
def test_llm_timeout_fallback(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])

    # First, let's start a session successfully
    mock_start_scene = {
        "turn": 1,
        "sim_time": "Day 0",
        "situation": "Initial situation",
        "map": {"focus_region": "test", "highlights": []},
        "active_domains": ["land"],
        "escalation_level": 1,
        "forces_status": {},
        "choices": [{"id": "c1", "label": "Test", "domain": "land", "risk": "low", "description": "test"}],
        "allow_freetext": True,
        "score_delta": 0,
        "visuals": {"loading_brief": {"text": "loading", "image_prompt_hint": "hint"}, "image_requests": []},
        "video_prompt": ""
    }
    
    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_start_scene
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        session_id = start_resp.json()["session_id"]

    # Now simulate a timeout on decide
    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_completion.side_effect = litellm.exceptions.Timeout("LLM Timeout", model="test", llm_provider="test")
        
        decide_resp = client_db.post(
            f"/api/wargame/{session_id}/decide",
            json={"choice_id": "c1"},
            headers=auth_user["headers"],
        )
        
        assert decide_resp.status_code == 200, f"Expected 200 fallback, got {decide_resp.status_code}: {decide_resp.text}"
        data = decide_resp.json()
        assert data["situation"] == "Connection to the simulation engine was interrupted, but field reports indicate the situation remains tense."

def test_invalid_json_repair(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])

    # Simulate Malformed JSON on start
    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        mock_response_content = '{"valid": true, "not json...'
        bad_response = type("Choice", (), {"message": type("Msg", (), {"content": mock_response_content})()})()
        
        # Valid response for the second attempt (repair)
        good_response_content = json.dumps({
            "turn": 1,
            "sim_time": "Day 0",
            "situation": "Initial situation",
            "map": {"focus_region": "test", "highlights": []},
            "active_domains": ["land"],
            "escalation_level": 1,
            "forces_status": {},
            "choices": [{"id": "c1", "label": "Test", "domain": "land", "risk": "low", "description": "test"}],
            "allow_freetext": True,
            "score_delta": 0,
            "visuals": {"loading_brief": {"text": "loading", "image_prompt_hint": "hint"}, "image_requests": []},
            "video_prompt": ""
        })
        good_response = type("Choice", (), {"message": type("Msg", (), {"content": good_response_content})()})()
        
        # litellm.completion returns the Response object
        mock_completion.side_effect = [
            type("Response", (), {"choices": [bad_response], "usage": type("Usage", (), {"total_tokens": 100})()})(),
            type("Response", (), {"choices": [good_response], "usage": type("Usage", (), {"total_tokens": 100})()})()
        ]
        
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 200, start_resp.text
        assert mock_completion.call_count == 2
        assert start_resp.json()["turn"]["turn"] == 1

def test_429_rate_limit(client_db, db, auth_user):
    scenario = _create_ready_scenario(db, auth_user["user_id"])

    with patch("app.services.llm_adapter.litellm.completion") as mock_completion:
        # Simulate rate limit
        rate_limit_error = litellm.exceptions.APIError(
            message="Rate limit exceeded",
            llm_provider="test",
            model="test",
            status_code=429,
        )
        mock_completion.side_effect = rate_limit_error
        
        start_resp = client_db.post(
            "/api/wargame/start",
            json={"scenario_id": str(scenario.id), "player_side": "IND"},
            headers=auth_user["headers"],
        )
        assert start_resp.status_code == 503, f"Expected 503, got {start_resp.status_code}: {start_resp.text}"
        assert "Retry-After" in start_resp.headers
