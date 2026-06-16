"""Tests for PostgreSQL pool/timeout configuration and hot-path indexes."""

from unittest.mock import patch

from app.config import Settings
from app.database import _postgres_engine_kwargs, hot_path_indexes_present


def test_postgres_engine_kwargs_env_gated():
    with patch(
        "app.database.settings",
        Settings(
            db_pool_size=10,
            db_max_overflow=5,
            db_pool_pre_ping=True,
        ),
    ):
        kwargs = _postgres_engine_kwargs()
    assert kwargs == {"pool_size": 10, "max_overflow": 5, "pool_pre_ping": True}


def test_postgres_engine_kwargs_empty_when_unset():
    with patch("app.database.settings", Settings()):
        assert _postgres_engine_kwargs() == {}


def test_hot_path_indexes_present_sqlite():
    indexes = hot_path_indexes_present()
    assert indexes["ix_game_sessions_user_id"] is True
    assert indexes["ix_game_turns_session_id"] is True