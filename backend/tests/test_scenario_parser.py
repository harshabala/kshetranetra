import json
from unittest.mock import patch

from app.services.scenario_parser import ScenarioParser


def test_parse_prompt_extracts_countries():
    mock_config = {
        "valid": True,
        "countries": [
            {"iso_code": "IND", "role": "defender", "name": "India"},
            {"iso_code": "CHN", "role": "aggressor", "name": "China"},
            {"iso_code": "PAK", "role": "aggressor", "name": "Pakistan"},
        ],
        "trigger_event": "Galwan Valley border skirmish escalates",
        "conflict_type": "conventional_war",
        "geographic_scope": {"primary_theaters": ["LAC_Ladakh", "LOC_Kashmir"], "region": "South_Asia"},
        "implied_alliances": [{"countries": ["CHN", "PAK"], "type": "coordinated_aggression"}],
        "time_horizon_days": 30,
        "time_resolution": "day",
    }

    with patch("app.services.scenario_parser.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_config
        parser = ScenarioParser()
        result = parser.parse("Galwan Valley escalation. China and Pakistan vs India.")

        assert result["valid"] is True
        assert len(result["countries"]) == 3
        assert result["countries"][0]["iso_code"] == "IND"


def test_parse_invalid_prompt():
    mock_config = {"valid": False, "reason": "This does not describe a geopolitical scenario"}

    with patch("app.services.scenario_parser.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.return_value = mock_config
        parser = ScenarioParser()
        result = parser.parse("How to bake a cake")

        assert result["valid"] is False
        assert "reason" in result
