from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from urllib.parse import urljoin

import httpx

from app.services.ingestion.base import IngestionResult, SourceRecord

WORLD_BANK_BASE_URL = "https://api.worldbank.org/v2/"


@dataclass(slots=True)
class WorldBankCountryMetrics:
    iso_code: str
    country_name: str | None
    gdp_usd: float | None = None
    population: int | None = None
    defense_budget_usd: float | None = None
    defense_budget_pct_gdp: float | None = None
    gdp_per_capita_usd: float | None = None
    source_url: str | None = None
    retrieved_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def to_record(self) -> SourceRecord:
        metrics = {
            "gdp_usd": self.gdp_usd,
            "population": self.population,
            "defense_budget_usd": self.defense_budget_usd,
            "defense_budget_pct_gdp": self.defense_budget_pct_gdp,
            "gdp_per_capita_usd": self.gdp_per_capita_usd,
        }
        return SourceRecord(
            source="world_bank",
            entity_type="country_metrics",
            external_id=self.iso_code.upper(),
            country_iso_code=self.iso_code.upper(),
            country_name=self.country_name,
            metrics=metrics,
            source_url=self.source_url,
            retrieved_at=self.retrieved_at,
        )


class WorldBankAdapter:
    source_name = "world_bank"

    def __init__(self, client: httpx.Client | None = None, base_url: str = WORLD_BANK_BASE_URL):
        self.client = client or httpx.Client(timeout=20.0)
        self.base_url = base_url.rstrip("/") + "/"

    def fetch_country_metrics(self, iso_codes: list[str]) -> IngestionResult:
        records: list[SourceRecord] = []
        warnings: list[str] = []
        retrieved_at = datetime.now(timezone.utc)

        for iso_code in sorted({code.upper() for code in iso_codes}):
            country_payload = self._fetch_country_bundle(iso_code)
            if not country_payload:
                warnings.append(f"No World Bank data found for {iso_code}")
                continue

            metrics = WorldBankCountryMetrics(
                iso_code=iso_code,
                country_name=country_payload["country_name"],
                gdp_usd=country_payload.get("gdp_usd"),
                population=country_payload.get("population"),
                defense_budget_usd=country_payload.get("defense_budget_usd"),
                defense_budget_pct_gdp=country_payload.get("defense_budget_pct_gdp"),
                gdp_per_capita_usd=country_payload.get("gdp_per_capita_usd"),
                source_url=country_payload.get("source_url"),
                retrieved_at=retrieved_at,
            )
            records.append(metrics.to_record())

        return IngestionResult(
            source=self.source_name,
            entity_type="country_metrics",
            retrieved_at=retrieved_at,
            records=records,
            warnings=warnings,
        )

    def close(self) -> None:
        self.client.close()

    def _fetch_country_bundle(self, iso_code: str) -> dict[str, Any] | None:
        indicators = {
            "gdp_usd": "NY.GDP.MKTP.CD",
            "population": "SP.POP.TOTL",
            "defense_budget_usd": "MS.MIL.XPND.CD",
            "defense_budget_pct_gdp": "MS.MIL.XPND.ZS",
            "gdp_per_capita_usd": "NY.GDP.PCAP.CD",
        }

        payload = {"country_name": None, "source_url": None}
        for key, indicator in indicators.items():
            value, metadata = self._fetch_latest_indicator(iso_code, indicator)
            payload[key] = value
            if metadata and not payload["country_name"]:
                payload["country_name"] = metadata.get("country_name")
                payload["source_url"] = metadata.get("source_url")

        if payload["country_name"] is None and all(payload.get(key) is None for key in indicators):
            return None

        return payload

    def _fetch_latest_indicator(self, iso_code: str, indicator: str) -> tuple[float | int | None, dict[str, Any] | None]:
        url = urljoin(self.base_url, f"country/{iso_code}/indicator/{indicator}")
        response = self.client.get(url, params={"format": "json", "per_page": 1, "mrnev": 1})
        response.raise_for_status()
        data = response.json()
        if not isinstance(data, list) or len(data) < 2 or not data[1]:
            return None, None

        row = data[1][0]
        value = row.get("value")
        parsed_value = self._coerce_number(value)
        metadata = {
            "country_name": row.get("country", {}).get("value"),
            "source_url": url,
        }
        return parsed_value, metadata

    @staticmethod
    def _coerce_number(value: Any) -> float | int | None:
        if value is None:
            return None

        if isinstance(value, (int, float)):
            return value

        if isinstance(value, str):
            cleaned = value.replace(",", "").strip()
            if not cleaned:
                return None
            try:
                number = float(cleaned)
            except ValueError:
                return None
            return int(number) if number.is_integer() else number

        return None
