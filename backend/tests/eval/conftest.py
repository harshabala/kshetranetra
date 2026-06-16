"""Pytest hooks and fixtures for game-master eval suite."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from pathlib import Path

import pytest

os.environ.setdefault("DATABASE_URL", "sqlite+pysqlite:///:memory:")
os.environ.setdefault("JWT_SECRET", "test_secret_for_pytest")
os.environ.setdefault("PASSLIB_BUILTIN_BCRYPT", "enabled")
os.environ.setdefault("TESTING", "true")

sqlite3.register_adapter(uuid.UUID, lambda u: str(u))
sqlite3.register_converter("UUID", lambda b: uuid.UUID(b.decode()))

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"

ERRANT_MISSILE_SCENARIO_CONFIG = {
    "valid": True,
    "countries": [
        {"iso_code": "IND", "role": "defender", "name": "India"},
        {"iso_code": "PAK", "role": "aggressor", "name": "Pakistan"},
    ],
    "trigger_event": "BrahMos missile accidentally lands in Pakistan",
    "conflict_type": "border_crisis",
    "geographic_scope": {
        "primary_theaters": ["Punjab_border", "LoC"],
        "region": "South_Asia",
    },
    "implied_alliances": [],
    "time_horizon_days": 14,
    "time_resolution": "day",
}

ERRANT_MISSILE_WORLD_STATE = {
    "as_of": "2026-06-08T00:00:00+00:00",
    "actors": [
        {
            "country": {"iso_code": "IND", "name": "India"},
            "role": "defender",
            "forces": [],
        },
        {
            "country": {"iso_code": "PAK", "name": "Pakistan"},
            "role": "aggressor",
            "forces": [],
        },
    ],
    "relationships": [],
    "geography": {},
    "recent_context": "Accidental missile incident.",
}


def _truthy_env(name: str) -> bool:
    return os.environ.get(name, "").strip().lower() in {"1", "true", "yes", "on"}


def pytest_configure(config: pytest.Config) -> None:
    config.addinivalue_line(
        "markers",
        "gm_eval: live game-master eval against a cheap LLM (requires GM_EVAL_LIVE=true)",
    )


def pytest_collection_modifyitems(config: pytest.Config, items: list[pytest.Item]) -> None:
    if _truthy_env("GM_EVAL_LIVE"):
        return
    skip_live = pytest.mark.skip(
        reason="GM_EVAL_LIVE not set; skipping live game-master eval"
    )
    for item in items:
        if "gm_eval" in item.keywords:
            item.add_marker(skip_live)


@pytest.fixture
def errant_missile_turn1() -> dict:
    return json.loads((FIXTURES_DIR / "errant_missile_turn1.json").read_text())


@pytest.fixture
def errant_missile_turn2() -> dict:
    return json.loads((FIXTURES_DIR / "errant_missile_turn2.json").read_text())


@pytest.fixture
def errant_missile_scenario_config() -> dict:
    return dict(ERRANT_MISSILE_SCENARIO_CONFIG)


@pytest.fixture
def errant_missile_world_state() -> dict:
    return dict(ERRANT_MISSILE_WORLD_STATE)