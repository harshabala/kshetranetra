"""Generic registry and validated file loader for curated scenario packs."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Mapping

from sqlalchemy.orm import Session

from app.models.knowledge import ScenarioPack
from app.services.scenario_pack_runtime import ScenarioPackError, validate_pack_metadata


SCENARIO_PACK_SCHEMA: dict[str, Any] = {
    "type": "object",
    "required": ["id", "version", "sources", "triggers", "constraints", "escalation_overlay"],
    "properties": {"id": {"type": "string"}, "version": {"type": ["integer", "string"]}, "sources": {"type": "array"}, "actors": {"type": "array"}, "flashpoints": {"type": "array"}, "causal_rules": {"type": "array"}, "triggers": {"type": "array"}, "constraints": {"type": "object"}, "escalation_overlay": {"type": "object"}},
}


class ScenarioPackRegistry:
    def __init__(self, db: Session):
        self.db = db

    def get(self, slug: str, version: int) -> ScenarioPack | None:
        return self.db.query(ScenarioPack).filter_by(slug=slug, version=version).one_or_none()

    def published(self) -> list[ScenarioPack]:
        return self.db.query(ScenarioPack).filter_by(status="published", is_current=True).order_by(ScenarioPack.title, ScenarioPack.slug).all()


class ScenarioPackLoader:
    """Validate pack shape before delegating persistence to the generic seed importer."""

    def __init__(self, db: Session):
        self.db = db

    def load_file(self, path: Path) -> int:
        payload = json.loads(path.read_text(encoding="utf-8"))
        self.validate(payload)
        # The importer owns atomic, idempotent upserts and source-link persistence.
        from app.seed.seed_loader import seed_scenario_pack_file
        return seed_scenario_pack_file(self.db, path)

    @staticmethod
    def validate(payload: Mapping[str, Any]) -> None:
        missing = [key for key in SCENARIO_PACK_SCHEMA["required"] if key not in payload]
        if missing:
            raise ScenarioPackError(f"Scenario pack is missing required fields: {', '.join(missing)}")
        if not isinstance(payload.get("id"), str) or not payload["id"].strip():
            raise ScenarioPackError("Scenario pack id must be a non-empty string")
        metadata = {key: value for key, value in payload.items() if key not in {"id", "slug", "version", "title"}}
        validate_pack_metadata(metadata)
