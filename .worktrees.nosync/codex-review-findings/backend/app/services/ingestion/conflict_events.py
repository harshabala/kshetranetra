"""Normalize semi-live conflict/news payloads into reusable context records.

This module intentionally stays independent from the world-state builder so the
retrieval and normalization layers can be tested in isolation and wired into the
simulation pipeline later.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import UTC, date, datetime
from typing import Any, Iterable, Mapping

import httpx
from sqlalchemy.orm import Session


@dataclass(slots=True)
class ConflictEventRecord:
    source: str
    external_id: str | None
    event_date: date
    country_codes: tuple[str, ...]
    region: str | None
    event_type: str
    subtype: str | None
    title: str | None
    description: str
    severity: str
    source_url: str | None
    actors: tuple[str, ...]
    locations: tuple[dict[str, Any], ...]
    raw: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class ConflictContextRecord:
    event_date: date
    country_code: str | None
    region: str | None
    event_count: int
    severity: str
    summary: str
    events: tuple[ConflictEventRecord, ...]


class ConflictEventAdapter:
    """Fetch and normalize ACLED/GDELT-like payloads."""

    def __init__(
        self,
        client: httpx.Client | None = None,
        acled_url: str | None = None,
        gdelt_url: str | None = None,
    ):
        self._client = client or httpx.Client(timeout=20.0)
        self._owns_client = client is None
        self.acled_url = acled_url or "https://example.invalid/acled"
        self.gdelt_url = gdelt_url or "https://example.invalid/gdelt"

    def close(self) -> None:
        if self._owns_client:
            self._client.close()

    def fetch_acled(self, params: Mapping[str, Any] | None = None) -> list[ConflictEventRecord]:
        payload = self._fetch_json(self.acled_url, params=params)
        return self.normalize_acled_payload(payload)

    def fetch_gdelt(self, params: Mapping[str, Any] | None = None) -> list[ConflictEventRecord]:
        payload = self._fetch_json(self.gdelt_url, params=params)
        return self.normalize_gdelt_payload(payload)

    def normalize_acled_payload(self, payload: Mapping[str, Any] | list[Any]) -> list[ConflictEventRecord]:
        return [self._normalize_acled_row(row) for row in self._iter_rows(payload)]

    def normalize_gdelt_payload(self, payload: Mapping[str, Any] | list[Any]) -> list[ConflictEventRecord]:
        return [self._normalize_gdelt_row(row) for row in self._iter_rows(payload)]

    def normalize_payload(self, source: str, payload: Mapping[str, Any] | list[Any]) -> list[ConflictEventRecord]:
        source_key = source.strip().lower()
        if source_key == "acled":
            return self.normalize_acled_payload(payload)
        if source_key == "gdelt":
            return self.normalize_gdelt_payload(payload)
        raise ValueError(f"Unsupported conflict source: {source}")

    def build_context_records(self, events: Iterable[ConflictEventRecord]) -> list[ConflictContextRecord]:
        buckets: dict[tuple[date, str | None, str | None], list[ConflictEventRecord]] = {}

        for event in events:
            country_codes = event.country_codes or (None,)
            for country_code in country_codes:
                key = (event.event_date, country_code, event.region)
                buckets.setdefault(key, []).append(event)

        context_records = [
            ConflictContextRecord(
                event_date=event_date,
                country_code=country_code,
                region=region,
                event_count=len(items),
                severity=self._aggregate_severity(items),
                summary=self._build_summary(items, country_code, region, event_date),
                events=tuple(items),
            )
            for (event_date, country_code, region), items in buckets.items()
        ]
        context_records.sort(key=lambda item: (item.event_date, item.country_code or "", item.region or ""))
        return context_records

    def _fetch_json(self, url: str, params: Mapping[str, Any] | None = None) -> dict[str, Any]:
        response = self._client.get(url, params=dict(params or {}))
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, Mapping):
            raise ValueError("Expected JSON object from conflict data source")
        return dict(payload)

    def _iter_rows(self, payload: Mapping[str, Any] | list[Any]) -> list[dict[str, Any]]:
        if isinstance(payload, list):
            return [row for row in payload if isinstance(row, Mapping)]

        for key in ("data", "events", "articles", "items", "results", "records"):
            value = payload.get(key)
            if isinstance(value, list):
                return [row for row in value if isinstance(row, Mapping)]

        if any(isinstance(value, list) for value in payload.values()):
            rows: list[dict[str, Any]] = []
            for value in payload.values():
                if isinstance(value, list):
                    rows.extend([row for row in value if isinstance(row, Mapping)])
            if rows:
                return rows

        return [dict(payload)]

    def _normalize_acled_row(self, row: Mapping[str, Any]) -> ConflictEventRecord:
        date_value = self._parse_date(
            row.get("event_date") or row.get("date") or row.get("eventDate") or row.get("datetime")
        )
        country_codes = self._extract_country_codes(
            row,
            keys=("iso", "country_iso", "country_code", "countryCode", "country_id"),
        )
        region = self._extract_region(row)
        description = self._first_text(
            row,
            "notes",
            "description",
            "summary",
            "event_description",
        )
        title = self._first_text(row, "event_type", "sub_event_type", "title")
        actors = self._extract_text_list(row, "actor1", "actor2", "actors")
        locations = self._extract_locations(row)

        fatalities = self._numeric_value(row.get("fatalities"))
        severity = self._severity_from_fatalities(fatalities, row, description, title)

        return ConflictEventRecord(
            source="acled",
            external_id=self._first_text(row, "event_id_cnty", "event_id", "id"),
            event_date=date_value,
            country_codes=country_codes,
            region=region,
            event_type=self._first_text(row, "event_type", "sub_event_type") or "unknown",
            subtype=self._first_text(row, "sub_event_type"),
            title=title,
            description=description or title or "Conflict event",
            severity=severity,
            source_url=self._first_text(row, "source_url", "url"),
            actors=actors,
            locations=locations,
            raw=dict(row),
        )

    def _normalize_gdelt_row(self, row: Mapping[str, Any]) -> ConflictEventRecord:
        date_value = self._parse_date(
            row.get("seendate") or row.get("date") or row.get("datetime") or row.get("event_date")
        )
        country_codes = self._extract_country_codes(
            row,
            keys=(
                "sourceCountryCode",
                "source_country_code",
                "countryCode",
                "country_code",
                "iso",
                "countries",
                "country",
            ),
        )
        region = self._extract_region(row)
        title = self._first_text(row, "title", "headline", "name")
        description = self._first_text(row, "summary", "description", "snippet", "content") or title or "News context"
        actors = self._extract_text_list(row, "countries", "actors", "entities")
        locations = self._extract_locations(row)

        severity = self._severity_from_text(description, title, row)
        return ConflictEventRecord(
            source="gdelt",
            external_id=self._first_text(row, "url", "id", "article_id", "docid"),
            event_date=date_value,
            country_codes=country_codes,
            region=region,
            event_type=self._classify_gdelt_event(description, title, row),
            subtype=self._first_text(row, "themes", "tone"),
            title=title,
            description=description,
            severity=severity,
            source_url=self._first_text(row, "url", "sourceUrl", "link"),
            actors=actors,
            locations=locations,
            raw=dict(row),
        )

    def _build_summary(
        self,
        events: list[ConflictEventRecord],
        country_code: str | None,
        region: str | None,
        event_date: date,
    ) -> str:
        if not events:
            return "No conflict events recorded."

        labels = [event.title or event.description for event in events[:3]]
        scope = country_code or region or "global"
        return f"{len(events)} conflict event(s) for {scope} on {event_date.isoformat()}: " + "; ".join(labels)

    def _aggregate_severity(self, events: list[ConflictEventRecord]) -> str:
        ranking = {"low": 0, "medium": 1, "high": 2, "critical": 3}
        severity = max(events, key=lambda event: ranking.get(event.severity, 1)).severity
        return severity

    def _severity_from_fatalities(self, fatalities: float | None, row: Mapping[str, Any], description: str, title: str | None) -> str:
        if fatalities is not None:
            if fatalities >= 20:
                return "critical"
            if fatalities >= 5:
                return "high"
            if fatalities >= 1:
                return "medium"
            return "low"
        return self._severity_from_text(description, title, row)

    def _severity_from_text(self, description: str, title: str | None, row: Mapping[str, Any]) -> str:
        text = f"{title or ''} {description}".lower()
        tone = self._numeric_value(row.get("tone"))
        if tone is not None and tone <= -5:
            return "high"
        if any(word in text for word in ("massacre", "airstrike", "bombard", "casualty", "escalat", "missile", "attack")):
            return "high"
        if any(word in text for word in ("protest", "statement", "talks", "meeting", "summit")):
            return "low"
        return "medium"

    def _classify_gdelt_event(self, description: str, title: str | None, row: Mapping[str, Any]) -> str:
        text = f"{title or ''} {description}".lower()
        if any(word in text for word in ("airstrike", "bombard", "missile", "rocket")):
            return "combat"
        if any(word in text for word in ("sanction", "embargo", "trade", "tariff")):
            return "economic"
        if any(word in text for word in ("talks", "meeting", "summit", "ceasefire", "negotiat")):
            return "diplomatic"
        if any(word in text for word in ("move", "deploy", "troop", "convoy", "build up")):
            return "movement"
        if any(word in text for word in ("supply", "blockade", "fuel", "logistics")):
            return "supply"
        return self._first_text(row, "event_type", "theme") or "news"

    def _extract_country_codes(
        self,
        row: Mapping[str, Any],
        *,
        keys: tuple[str, ...],
    ) -> tuple[str, ...]:
        codes: list[str] = []
        for key in keys:
            value = row.get(key)
            if isinstance(value, str):
                self._append_code(codes, value)
            elif isinstance(value, list):
                for item in value:
                    if isinstance(item, str):
                        self._append_code(codes, item)
                    elif isinstance(item, Mapping):
                        for nested_key in ("iso", "iso3", "code", "country_code", "countryCode"):
                            nested_value = item.get(nested_key)
                            if isinstance(nested_value, str):
                                self._append_code(codes, nested_value)
                                break
            elif isinstance(value, Mapping):
                for nested_key in ("iso", "iso3", "code", "country_code", "countryCode"):
                    nested_value = value.get(nested_key)
                    if isinstance(nested_value, str):
                        self._append_code(codes, nested_value)
                        break

        return tuple(dict.fromkeys(codes))

    def _append_code(self, codes: list[str], value: str) -> None:
        normalized = value.strip().upper()
        if len(normalized) in {2, 3} and normalized not in codes:
            codes.append(normalized)

    def _extract_region(self, row: Mapping[str, Any]) -> str | None:
        for key in ("region", "subregion", "continent", "sourceRegion", "geo_region", "world_region"):
            value = row.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
        return None

    def _extract_text_list(self, row: Mapping[str, Any], *keys: str) -> tuple[str, ...]:
        values: list[str] = []
        for key in keys:
            value = row.get(key)
            if isinstance(value, str) and value.strip():
                values.append(value.strip())
            elif isinstance(value, list):
                for item in value:
                    if isinstance(item, str) and item.strip():
                        values.append(item.strip())
                    elif isinstance(item, Mapping):
                        text = self._first_text(item, "name", "label", "code", "country", "iso")
                        if text:
                            values.append(text)
        return tuple(dict.fromkeys(values))

    def _extract_locations(self, row: Mapping[str, Any]) -> tuple[dict[str, Any], ...]:
        locations: list[dict[str, Any]] = []
        if isinstance(row.get("location"), Mapping):
            loc = row["location"]
            entry = {
                "lat": self._numeric_value(loc.get("lat") or loc.get("latitude")),
                "lng": self._numeric_value(loc.get("lng") or loc.get("lon") or loc.get("longitude")),
                "label": self._first_text(loc, "name", "label"),
            }
            if entry["lat"] is not None and entry["lng"] is not None:
                locations.append(entry)

        lat = self._numeric_value(row.get("lat") or row.get("latitude"))
        lng = self._numeric_value(row.get("lng") or row.get("lon") or row.get("longitude"))
        if lat is not None and lng is not None:
            locations.append({"lat": lat, "lng": lng, "label": self._first_text(row, "location_name", "place")})

        coords = row.get("coordinates")
        if isinstance(coords, (list, tuple)) and len(coords) >= 2:
            lng_value = self._numeric_value(coords[0])
            lat_value = self._numeric_value(coords[1])
            if lat_value is not None and lng_value is not None:
                locations.append({"lat": lat_value, "lng": lng_value, "label": self._first_text(row, "location_name", "place")})

        return tuple(locations)

    def _first_text(self, row: Mapping[str, Any], *keys: str) -> str | None:
        for key in keys:
            value = row.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
        return None

    def _numeric_value(self, value: Any) -> float | None:
        if isinstance(value, (int, float)):
            return float(value)
        if isinstance(value, str):
            try:
                return float(value)
            except ValueError:
                return None
        return None

    def _parse_date(self, value: Any) -> date:
        if isinstance(value, date) and not isinstance(value, datetime):
            return value
        if isinstance(value, datetime):
            return value.date()
        if isinstance(value, str):
            text = value.strip()
            for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%Y-%m-%dT%H:%M:%S%z", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S"):
                try:
                    parsed = datetime.strptime(text, fmt)
                    return parsed.date()
                except ValueError:
                    continue
            try:
                return datetime.fromisoformat(text.replace("Z", "+00:00")).date()
            except ValueError:
                pass
        return datetime.now().date()


def persist_conflict_events(db: Session, events: Iterable[ConflictEventRecord]) -> int:
    """Bulk-insert fetched conflict events into the conflict_events table.

    Returns the number of rows inserted.
    """
    from app.models.conflict_event import ConflictEvent

    rows: list[ConflictEvent] = []
    for event in events:
        actors = list(event.actors) if event.actors else []
        actor1 = actors[0][:200] if len(actors) >= 1 else None
        actor2 = actors[1][:200] if len(actors) >= 2 else None
        country = event.country_codes[0][:3] if event.country_codes else None

        location_name: str | None = None
        latitude: float | None = None
        longitude: float | None = None
        if event.locations:
            first_loc = event.locations[0]
            location_name = str(first_loc.get("label") or "")[:300] or None
            latitude = first_loc.get("lat")
            longitude = first_loc.get("lng")

        rows.append(
            ConflictEvent(
                event_id_external=event.external_id[:100] if event.external_id else None,
                event_date=event.event_date,
                event_type=event.event_type[:100] if event.event_type else None,
                actor1=actor1,
                actor2=actor2,
                country=country,
                location_name=location_name,
                latitude=latitude,
                longitude=longitude,
                fatalities=0,
                description=event.description,
                source_dataset=event.source[:50] if event.source else None,
                source_url=event.source_url,
                raw_data=event.raw,
                fetched_at=datetime.now(UTC),
            )
        )
    if rows:
        db.add_all(rows)
        db.flush()
    return len(rows)
