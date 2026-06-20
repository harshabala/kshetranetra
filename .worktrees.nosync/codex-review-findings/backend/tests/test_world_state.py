from datetime import UTC, date, datetime
from unittest.mock import MagicMock, patch

from app.models.country import Country
from app.models.ingestion import DataIngestionLog
from app.services.ingestion.base import (
    IngestionResult,
    NewsArticleRecord,
    NewsContextBundle,
    NewsContextQuery,
    SourceRecord,
)
from app.services.ingestion.conflict_events import ConflictContextRecord, ConflictEventRecord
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

    builder = WorldStateBuilder(mock_db, enable_external_enrichment=False)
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
    assert "Border escalation" in result["recent_context"]


def test_build_world_state_enriches_country_metrics_and_context(db):
    country = Country(
        name="India",
        iso_code="IND",
        region="South Asia",
        gdp_usd=3_500_000_000_000,
        defense_budget_usd=70_000_000_000,
        political_alignment="non-aligned",
        population=1_430_000_000,
        source="seed_data",
    )
    db.add(country)
    db.commit()

    class FakeWorldBankAdapter:
        def fetch_country_metrics(self, iso_codes):
            assert iso_codes == ["IND"]
            return IngestionResult(
                source="world_bank",
                entity_type="country_metrics",
                retrieved_at=datetime(2026, 3, 22, 10, 0, tzinfo=UTC),
                records=[
                    SourceRecord(
                        source="world_bank",
                        entity_type="country_metrics",
                        external_id="IND",
                        country_iso_code="IND",
                        country_name="India",
                        metrics={
                            "gdp_usd": 3_900_000_000_000,
                            "defense_budget_usd": 75_000_000_000,
                            "population": 1_440_000_000,
                        },
                    )
                ],
            )

    class FakeNewsRetriever:
        def collect(self, query: NewsContextQuery):
            assert query.country_codes == ("ind",)
            return NewsContextBundle(
                query=query,
                retrieved_at=datetime(2026, 3, 22, 11, 0, tzinfo=UTC),
                articles=[
                    NewsArticleRecord(
                        source_name="Security Feed",
                        source_kind="rss",
                        source_url="https://feeds.example.com/security.xml",
                        title="India and China reinforce border positions",
                        url="https://example.com/india-china-border",
                        summary="Both countries moved additional armor into the sector.",
                        published_at=datetime(2026, 3, 22, 9, 30, tzinfo=UTC),
                    )
                ],
            )

    class FakeConflictAdapter:
        def fetch_gdelt(self, params):
            assert params["countries"] == "ind"
            return [
                ConflictEventRecord(
                    source="gdelt",
                    external_id="gdelt-1",
                    event_date=date(2026, 3, 22),
                    country_codes=("IND",),
                    region="South Asia",
                    event_type="combat",
                    subtype=None,
                    title="Border talks collapse after missile strike",
                    description="Coverage of a missile strike and renewed escalation.",
                    severity="high",
                    source_url="https://example.com/conflict",
                    actors=("IND", "CHN"),
                    locations=(),
                )
            ]

        def build_context_records(self, events):
            assert len(events) == 1
            return [
                ConflictContextRecord(
                    event_date=date(2026, 3, 22),
                    country_code="IND",
                    region="South Asia",
                    event_count=1,
                    severity="high",
                    summary="1 conflict event for IND on 2026-03-22: Border talks collapse after missile strike",
                    events=tuple(events),
                )
            ]

    builder = WorldStateBuilder(
        db,
        world_bank_adapter=FakeWorldBankAdapter(),
        news_retriever=FakeNewsRetriever(),
        conflict_adapter=FakeConflictAdapter(),
        enable_external_enrichment=True,
    )

    result = builder.build({
        "countries": [{"iso_code": "IND", "name": "India", "role": "defender"}],
        "geographic_scope": {"primary_theaters": ["LAC_Ladakh"], "region": "South Asia"},
        "trigger_event": "Border escalation",
    })

    refreshed_country = (
        db.query(Country)
        .filter(
            Country.iso_code == "IND",
            Country.gdp_usd == 3_900_000_000_000,
        )
        .order_by(Country.valid_from.desc())
        .first()
    )
    logs = db.query(DataIngestionLog).filter(
        DataIngestionLog.source.in_(["world_bank", "news", "conflict"])
    ).all()

    assert len(result["actors"]) == 1
    assert result["actors"][0]["country"]["gdp_usd"] == 3_900_000_000_000
    assert refreshed_country is not None
    assert refreshed_country.population == 1_440_000_000
    assert refreshed_country.defense_budget_usd == 75_000_000_000
    assert refreshed_country.is_current is True
    assert "News context:" in result["recent_context"]
    assert "Conflict context:" in result["recent_context"]
    assert "India and China reinforce border positions" in result["recent_context"]
    assert len(logs) >= 3


def test_build_world_state_gracefully_handles_enrichment_failures(db):
    db.add(Country(
        name="India",
        iso_code="IND",
        region="South Asia",
        gdp_usd=3_500_000_000_000,
        defense_budget_usd=70_000_000_000,
        political_alignment="non-aligned",
        population=1_430_000_000,
        source="seed_data",
    ))
    db.commit()

    class FailingWorldBankAdapter:
        def fetch_country_metrics(self, iso_codes):
            raise RuntimeError("world bank unavailable")

    class FailingNewsRetriever:
        def collect(self, query):
            raise RuntimeError("news unavailable")

    class FailingConflictAdapter:
        def fetch_gdelt(self, params):
            raise RuntimeError("conflict unavailable")

    builder = WorldStateBuilder(
        db,
        world_bank_adapter=FailingWorldBankAdapter(),
        news_retriever=FailingNewsRetriever(),
        conflict_adapter=FailingConflictAdapter(),
        enable_external_enrichment=True,
    )

    result = builder.build({
        "countries": [{"iso_code": "IND", "name": "India", "role": "defender"}],
        "geographic_scope": {"primary_theaters": ["LAC_Ladakh"], "region": "South Asia"},
        "trigger_event": "Border escalation",
    })

    logs = db.query(DataIngestionLog).filter(
        DataIngestionLog.status == "failed"
    ).all()

    assert len(result["actors"]) == 1
    assert result["actors"][0]["country"]["iso_code"] == "IND"
    assert result["actors"][0]["country"]["gdp_usd"] == 3_500_000_000_000
    assert result["recent_context"] == "Scenario triggered by: Border escalation"
    assert len(logs) >= 3
    assert all(log.status == "failed" for log in logs)
