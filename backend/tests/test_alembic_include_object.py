"""Alembic autogenerate must ignore PostGIS tiger/geocoder tables."""

import importlib.util
from pathlib import Path

from sqlalchemy import Column, Index, Integer, MetaData, Table, UniqueConstraint

from app.database import Base
import app.models  # noqa: F401


def _load_alembic_env():
    env_path = Path(__file__).resolve().parents[1] / "alembic" / "env.py"
    spec = importlib.util.spec_from_file_location("kshetranetra_alembic_env", env_path)
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def test_include_object_rejects_postgis_tiger_table():
    env = _load_alembic_env()
    tiger = Table("loader_lookuptables", MetaData(), Column("id", Integer))
    assert env.include_object(tiger, "loader_lookuptables", "table", True, None) is False


def test_include_object_accepts_app_table():
    env = _load_alembic_env()
    assert "users" in Base.metadata.tables
    users = Base.metadata.tables["users"]
    assert env.include_object(users, "users", "table", False, None) is True


def test_include_object_rejects_index_and_constraint_on_unmanaged_table():
    env = _load_alembic_env()
    tiger = Table(
        "loader_lookuptables",
        MetaData(),
        Column("id", Integer),
        UniqueConstraint("id", name="loader_lookuptables_id_key"),
    )
    idx = Index("ix_loader_lookuptables_id", tiger.c.id)
    constraint = next(iter(tiger.constraints))
    assert env.include_object(idx, "ix_loader_lookuptables_id", "index", True, None) is False
    assert (
        env.include_object(
            constraint,
            constraint.name,
            "unique_constraint",
            True,
            None,
        )
        is False
    )


def test_include_object_keeps_columns_on_app_tables():
    env = _load_alembic_env()
    users = Base.metadata.tables["users"]
    column = next(iter(users.columns))
    assert env.include_object(column, column.name, "column", False, None) is True
