from unittest.mock import MagicMock, patch

from app.services.world_state_builder import WorldStateBuilder


def test_build_world_state_returns_actors():
    mock_db = MagicMock()

    mock_country = MagicMock()
    mock_country.name = "India"
    mock_country.iso_code = "IND"
    mock_country.gdp_usd = 3.9e12
    mock_country.defense_budget_usd = 74e9
    mock_country.population = 1_440_000_000

    mock_db.query.return_value.filter.return_value.first.return_value = mock_country
    mock_db.query.return_value.filter.return_value.all.return_value = [mock_country]

    builder = WorldStateBuilder(mock_db)
    scenario_config = {
        "countries": [{"iso_code": "IND", "name": "India", "role": "defender"}],
        "geographic_scope": {"primary_theaters": ["LAC_Ladakh"], "region": "South_Asia"},
        "trigger_event": "Border escalation",
    }

    with patch.object(builder, "_get_military_for_country", return_value=[]):
        with patch.object(builder, "_get_relationships", return_value=[]):
            with patch.object(builder, "_enrich_geography", return_value={}):
                result = builder.build(scenario_config)

    assert "actors" in result
    assert "as_of" in result
    assert len(result["actors"]) == 1
    assert result["actors"][0]["country"]["iso_code"] == "IND"
