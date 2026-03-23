from unittest.mock import Mock, patch

from app.services.ingestion.world_bank import WorldBankAdapter


def _indicator_response(country_name: str, value):
    response = Mock()
    response.raise_for_status = Mock()
    response.json.return_value = [
        {"page": 1, "pages": 1, "per_page": 1, "total": 1},
        [
            {
                "country": {"value": country_name},
                "value": value,
            }
        ],
    ]
    return response


def test_world_bank_adapter_fetches_normalized_country_metrics():
    adapter = WorldBankAdapter()

    def fake_get(url, params=None):
        if "NY.GDP.MKTP.CD" in url:
            return _indicator_response("India", 3_700_000_000_000)
        if "SP.POP.TOTL" in url:
            return _indicator_response("India", 1_440_000_000)
        if "MS.MIL.XPND.CD" in url:
            return _indicator_response("India", 75_000_000_000)
        if "MS.MIL.XPND.ZS" in url:
            return _indicator_response("India", 2.1)
        if "NY.GDP.PCAP.CD" in url:
            return _indicator_response("India", 2_574.32)
        raise AssertionError(f"Unexpected URL: {url}")

    with patch.object(adapter.client, "get", side_effect=fake_get) as mock_get:
        result = adapter.fetch_country_metrics(["ind"])

    assert result.source == "world_bank"
    assert result.entity_type == "country_metrics"
    assert len(result.records) == 1
    record = result.records[0]
    assert record.country_iso_code == "IND"
    assert record.country_name == "India"
    assert record.metrics["gdp_usd"] == 3_700_000_000_000
    assert record.metrics["population"] == 1_440_000_000
    assert record.metrics["defense_budget_usd"] == 75_000_000_000
    assert record.metrics["defense_budget_pct_gdp"] == 2.1
    assert record.metrics["gdp_per_capita_usd"] == 2_574.32
    assert mock_get.call_count == 5


def test_world_bank_adapter_returns_warning_when_country_has_no_data():
    adapter = WorldBankAdapter()

    response = Mock()
    response.raise_for_status = Mock()
    response.json.return_value = [{"page": 1}, []]

    with patch.object(adapter.client, "get", return_value=response):
        result = adapter.fetch_country_metrics(["zzz"])

    assert result.records == []
    assert result.warnings == ["No World Bank data found for ZZZ"]
