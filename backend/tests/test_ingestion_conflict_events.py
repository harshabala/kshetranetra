from unittest.mock import MagicMock

from app.services.ingestion.conflict_events import ConflictEventAdapter


def test_normalize_acled_payload_groups_by_country_and_date():
    adapter = ConflictEventAdapter(client=MagicMock())
    payload = {
        "data": [
            {
                "event_id_cnty": "IND001",
                "event_date": "2026-03-20",
                "iso": "IND",
                "country": "India",
                "region": "South Asia",
                "event_type": "Battles",
                "sub_event_type": "Armed clash",
                "notes": "Border clash near the front line.",
                "actor1": "India Army",
                "actor2": "China Army",
                "fatalities": 12,
                "latitude": 28.6,
                "longitude": 77.2,
            },
            {
                "event_id_cnty": "PAK001",
                "event_date": "2026-03-20",
                "iso": "PAK",
                "country": "Pakistan",
                "region": "South Asia",
                "event_type": "Protests",
                "notes": "Public protest over border tensions.",
                "fatalities": 0,
            },
        ]
    }

    records = adapter.normalize_acled_payload(payload)
    contexts = adapter.build_context_records(records)

    assert len(records) == 2
    assert records[0].source == "acled"
    assert records[0].severity == "high"
    assert records[0].country_codes == ("IND",)
    assert records[0].locations[0]["lat"] == 28.6
    assert len(contexts) == 2
    assert contexts[0].country_code == "IND"
    assert contexts[0].event_date.isoformat() == "2026-03-20"
    assert "conflict event(s)" in contexts[0].summary.lower()


def test_normalize_gdelt_payload_supports_country_lists_and_http_fetch():
    client = MagicMock()
    response = MagicMock()
    response.raise_for_status.return_value = None
    response.json.return_value = {
        "articles": [
            {
                "id": "gdelt-1",
                "seendate": "2026-03-21T10:00:00Z",
                "title": "Border talks collapse after missile strike",
                "summary": "Coverage of a missile strike and renewed escalation.",
                "countries": ["IND", "PAK"],
                "region": "South Asia",
                "url": "https://example.test/article",
                "tone": -4,
            }
        ]
    }
    client.get.return_value = response

    adapter = ConflictEventAdapter(client=client, gdelt_url="https://example.test/gdelt")
    records = adapter.fetch_gdelt({"query": "India Pakistan"})
    contexts = adapter.build_context_records(records)

    client.get.assert_called_once_with("https://example.test/gdelt", params={"query": "India Pakistan"})
    assert len(records) == 1
    assert records[0].source == "gdelt"
    assert records[0].event_type == "combat"
    assert records[0].country_codes == ("IND", "PAK")
    assert records[0].severity == "high"
    assert len(contexts) == 2
    assert {context.country_code for context in contexts} == {"IND", "PAK"}


def test_normalize_payload_rejects_unknown_source():
    adapter = ConflictEventAdapter(client=MagicMock())

    try:
        adapter.normalize_payload("unknown", {})
    except ValueError as exc:
        assert "Unsupported conflict source" in str(exc)
    else:
        raise AssertionError("Expected ValueError for unsupported source")
