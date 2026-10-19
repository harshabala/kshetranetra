from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.config import settings
from app.models.country import Country
from app.models.military import MilitaryInventory
from app.models.relationship import CountryRelationship
from app.services.ingestion.base import NewsContextQuery, SourceRecord
from app.services.ingestion.conflict_events import ConflictContextRecord, ConflictEventAdapter
from app.services.ingestion.logging import IngestionLogService
from app.services.ingestion.news import NewsContextRetriever
from app.services.ingestion.world_bank import WorldBankAdapter


class WorldStateBuilder:
    def __init__(
        self,
        db: Session,
        *,
        world_bank_adapter: WorldBankAdapter | None = None,
        news_retriever: NewsContextRetriever | None = None,
        conflict_adapter: ConflictEventAdapter | None = None,
        log_service: IngestionLogService | None = None,
        enable_external_enrichment: bool | None = None,
    ):
        self.db = db
        self.log_service = log_service or IngestionLogService(db)
        self.enable_external_enrichment = (
            settings.enable_external_enrichment
            if enable_external_enrichment is None
            else enable_external_enrichment
        )
        self.world_bank_adapter = world_bank_adapter
        self.news_retriever = news_retriever
        self.conflict_adapter = conflict_adapter

    def build(self, scenario_config: dict) -> dict:
        """Build a complete world state snapshot from scenario config."""
        country_specs = scenario_config.get("countries", [])
        iso_codes = [c["iso_code"] for c in country_specs if c.get("iso_code")]

        self._maybe_refresh_country_metrics(iso_codes)
        country_map = self._load_country_map(iso_codes)

        actors = []
        for country_info in country_specs:
            iso = country_info["iso_code"]
            country = country_map.get(iso)
            if not country:
                continue

            forces = self._get_military_for_country(country.id)
            actors.append({
                "country": {
                    "iso_code": country.iso_code,
                    "name": country.name,
                    "gdp_usd": country.gdp_usd,
                    "defense_budget_usd": country.defense_budget_usd,
                    "population": country.population,
                },
                "role": country_info.get("role", "neutral"),
                "forces": forces,
            })

        relationships = self._get_relationships(iso_codes)
        geography = self._enrich_geography(scenario_config.get("geographic_scope", {}))
        recent_context = self._build_recent_context(scenario_config, country_map)

        return {
            "as_of": datetime.now(timezone.utc).isoformat(),
            "actors": actors,
            "relationships": relationships,
            "geography": geography,
            "recent_context": recent_context,
        }

    def _load_country_map(self, iso_codes: list[str]) -> dict[str, Country]:
        countries = (
            self.db.query(Country)
            .filter(Country.iso_code.in_(iso_codes), Country.is_current.is_(True))
            .all()
        )
        return {country.iso_code: country for country in countries}

    def _maybe_refresh_country_metrics(self, iso_codes: list[str]) -> None:
        adapter = self._resolve_world_bank_adapter()
        if not adapter or not iso_codes:
            return

        if not self.log_service.is_stale(
            "world_bank",
            "country_metrics",
            settings.world_bank_refresh_max_age_hours,
            entity_key=self._country_metrics_key(iso_codes),
        ):
            return

        status = "success"
        updated = 0
        try:
            result = adapter.fetch_country_metrics(iso_codes)
            with self.db.begin_nested():
                updated = self._apply_country_metric_records(result.records)
                if result.errors:
                    status = "failed"
                elif result.warnings:
                    status = "partial"
                self.log_service.record(
                    result.source,
                    result.entity_type,
                    records_updated=updated,
                    status=status,
                    entity_key=self._country_metrics_key(iso_codes),
                    pulled_at=result.retrieved_at,
                )
            self.db.commit()
        except Exception:
            with self.db.begin_nested():
                self.log_service.record(
                    "world_bank",
                    "country_metrics",
                    records_updated=updated,
                    status="failed",
                    entity_key=self._country_metrics_key(iso_codes),
                )
            self.db.commit()

    def _resolve_world_bank_adapter(self) -> WorldBankAdapter | None:
        if self.world_bank_adapter is not None:
            return self.world_bank_adapter
        if not self.enable_external_enrichment or not settings.enable_country_metrics_refresh:
            return None
        self.world_bank_adapter = WorldBankAdapter()
        return self.world_bank_adapter

    def _resolve_news_retriever(self) -> NewsContextRetriever | None:
        if self.news_retriever is not None:
            return self.news_retriever
        if not self.enable_external_enrichment or not settings.enable_news_context:
            return None
        self.news_retriever = NewsContextRetriever.from_env()
        return self.news_retriever

    def _resolve_conflict_adapter(self) -> ConflictEventAdapter | None:
        if self.conflict_adapter is not None:
            return self.conflict_adapter
        if not self.enable_external_enrichment or not settings.enable_conflict_context:
            return None
        self.conflict_adapter = ConflictEventAdapter(
            acled_url=settings.acled_base_url,
            gdelt_url=settings.gdelt_base_url,
        )
        return self.conflict_adapter

    def _apply_country_metric_records(self, records: list[SourceRecord]) -> int:
        updated = 0
        for record in records:
            existing = (
                self.db.query(Country)
                .filter(Country.iso_code == record.country_iso_code, Country.is_current.is_(True))
                .first()
            )
            if existing is None:
                self.db.add(Country(
                    name=record.country_name or record.country_iso_code or record.external_id,
                    iso_code=(record.country_iso_code or record.external_id).upper(),
                    region=None,
                    gdp_usd=self._as_float(record.metrics.get("gdp_usd")),
                    defense_budget_usd=self._as_float(record.metrics.get("defense_budget_usd")),
                    political_alignment=None,
                    population=self._as_int(record.metrics.get("population")),
                    source=record.source,
                ))
                updated += 1
                continue

            next_values = {
                "name": record.country_name or existing.name,
                "gdp_usd": self._merge_number(existing.gdp_usd, record.metrics.get("gdp_usd"), float),
                "defense_budget_usd": self._merge_number(existing.defense_budget_usd, record.metrics.get("defense_budget_usd"), float),
                "population": self._merge_number(existing.population, record.metrics.get("population"), int),
            }
            has_changes = any(
                getattr(existing, field) != value
                for field, value in next_values.items()
            )
            if not has_changes:
                continue

            existing.is_current = False
            existing.valid_to = record.retrieved_at
            replacement = Country(
                name=next_values["name"],
                iso_code=existing.iso_code,
                region=existing.region,
                gdp_usd=next_values["gdp_usd"],
                defense_budget_usd=next_values["defense_budget_usd"],
                political_alignment=existing.political_alignment,
                population=next_values["population"],
                source=record.source,
                valid_from=record.retrieved_at,
            )
            self.db.add(replacement)
            updated += 1

        return updated

    def _build_recent_context(self, scenario_config: dict, country_map: dict[str, Country]) -> str:
        lines = [f"Scenario triggered by: {scenario_config.get('trigger_event', 'Unknown')}"]
        query = self._build_context_query(scenario_config, country_map)

        news_context = self._collect_news_context(query)
        if news_context:
            lines.append("News context:")
            lines.extend(f"- {item}" for item in news_context)

        conflict_context = self._collect_conflict_context(query)
        if conflict_context:
            lines.append("Conflict context:")
            lines.extend(f"- {item}" for item in conflict_context)

        return "\n".join(lines)

    def _build_context_query(self, scenario_config: dict, country_map: dict[str, Country]) -> NewsContextQuery:
        countries = scenario_config.get("countries", [])
        keywords = {
            *self._extract_terms(scenario_config.get("trigger_event", "")),
            *self._extract_terms(scenario_config.get("prompt_text", "")),
        }

        geographic_scope = scenario_config.get("geographic_scope", {})
        if isinstance(geographic_scope, dict):
            keywords.update(self._extract_terms(geographic_scope.get("region", "")))
            for theater in geographic_scope.get("primary_theaters", []) or []:
                keywords.update(self._extract_terms(theater))

        return NewsContextQuery(
            country_codes=tuple(country.get("iso_code", "") for country in countries),
            country_names=tuple(
                country_map[country["iso_code"]].name
                for country in countries
                if country.get("iso_code") in country_map
            ),
            keywords=tuple(sorted(keywords)),
            max_items=settings.news_context_max_items,
            lookback_days=settings.news_context_lookback_days,
            label=scenario_config.get("trigger_event", "scenario"),
        )

    def _collect_news_context(self, query: NewsContextQuery) -> list[str]:
        retriever = self._resolve_news_retriever()
        if retriever is None:
            return []

        try:
            bundle = retriever.collect(query)
            status = "partial" if bundle.errors else "success"
            with self.db.begin_nested():
                self.log_service.record(
                    "news_context",
                    "recent_context",
                    records_updated=len(bundle.articles),
                    status=status,
                    entity_key=self._context_entity_key(query),
                    pulled_at=bundle.retrieved_at,
                )
            self.db.commit()
            return [
                self._format_news_article(article)
                for article in bundle.top_articles(limit=min(3, query.max_items))
            ]
        except Exception:
            with self.db.begin_nested():
                self.log_service.record(
                    "news_context",
                    "recent_context",
                    status="failed",
                    entity_key=self._context_entity_key(query),
                )
            self.db.commit()
            return []

    def _collect_conflict_context(self, query: NewsContextQuery) -> list[str]:
        adapter = self._resolve_conflict_adapter()
        if adapter is None:
            return []

        params = {
            "countries": ",".join(query.country_codes),
            "query": query.query_string(),
            "limit": query.max_items,
        }

        try:
            source = settings.conflict_context_source.strip().lower()
            events = (
                adapter.fetch_acled(params=params)
                if source == "acled"
                else adapter.fetch_gdelt(params=params)
            )
            context_records = adapter.build_context_records(events)
            with self.db.begin_nested():
                self.log_service.record(
                    "conflict_context",
                    source,
                    records_updated=len(events),
                    status="success",
                    entity_key=self._context_entity_key(query),
                )
            self.db.commit()
            return [
                self._format_conflict_record(record)
                for record in context_records[:3]
            ]
        except Exception:
            with self.db.begin_nested():
                self.log_service.record(
                    "conflict_context",
                    settings.conflict_context_source,
                    status="failed",
                    entity_key=self._context_entity_key(query),
                )
            self.db.commit()
            return []

    def _get_military_for_country(self, country_id) -> list[dict]:
        items = (
            self.db.query(MilitaryInventory)
            .filter(MilitaryInventory.country_id == country_id, MilitaryInventory.is_current.is_(True))
            .all()
        )
        return [
            {
                "domain": item.domain,
                "category": item.category,
                "equipment_name": item.equipment_name,
                "count": item.count,
                "quality_score": item.quality_score,
            }
            for item in items
        ]

    def _get_relationships(self, iso_codes: list[str]) -> list[dict]:
        countries = (
            self.db.query(Country)
            .filter(Country.iso_code.in_(iso_codes), Country.is_current.is_(True))
            .all()
        )
        country_ids = [c.id for c in countries]
        iso_map = {c.id: c.iso_code for c in countries}

        rels = (
            self.db.query(CountryRelationship)
            .filter(
                CountryRelationship.country_a_id.in_(country_ids),
                CountryRelationship.country_b_id.in_(country_ids),
                CountryRelationship.is_current.is_(True),
            )
            .all()
        )
        return [
            {
                "country_a": iso_map.get(r.country_a_id),
                "country_b": iso_map.get(r.country_b_id),
                "rel_type": r.rel_type,
                "hostility_score": r.hostility_score,
            }
            for r in rels
        ]

    def _enrich_geography(self, geographic_scope: dict) -> dict:
        return geographic_scope

    @staticmethod
    def _extract_terms(value: Any) -> set[str]:
        text = str(value or "")
        candidates = re.findall(r"[A-Za-z][A-Za-z0-9_-]{2,}", text)
        return {candidate.replace("_", " ").strip().lower() for candidate in candidates}

    @staticmethod
    def _format_news_article(article) -> str:
        published = article.published_at.isoformat() if article.published_at else "undated"
        return f"{article.title} ({article.source_name}, {published})"

    @staticmethod
    def _format_conflict_record(record: ConflictContextRecord) -> str:
        scope = record.country_code or record.region or "global"
        return f"{record.summary} [severity={record.severity}, scope={scope}]"

    @staticmethod
    def _country_metrics_key(iso_codes: list[str]) -> str:
        return ",".join(sorted({code.upper() for code in iso_codes if code}))

    @staticmethod
    def _context_entity_key(query: NewsContextQuery) -> str:
        if query.country_codes:
            return "|".join(sorted(code.upper() for code in query.country_codes))
        if query.country_names:
            return "|".join(query.country_names)
        return query.label or "global"

    @staticmethod
    def _merge_number(current, incoming, caster):
        if incoming is None:
            return current
        try:
            return caster(incoming)
        except (TypeError, ValueError):
            return current

    @staticmethod
    def _as_float(value: Any) -> float | None:
        if value is None:
            return None
        try:
            return float(value)
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _as_int(value: Any) -> int | None:
        if value is None:
            return None
        try:
            return int(value)
        except (TypeError, ValueError):
            return None
