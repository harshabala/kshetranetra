import sqlite3

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings


def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    if isinstance(dbapi_connection, sqlite3.Connection):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def _apply_postgres_statement_timeout(dbapi_connection, _connection_record) -> None:
    timeout_ms = settings.db_statement_timeout_ms
    if not timeout_ms or timeout_ms <= 0:
        return
    cursor = dbapi_connection.cursor()
    try:
        cursor.execute("SET statement_timeout = %s", (str(timeout_ms),))
    finally:
        cursor.close()


def _postgres_engine_kwargs() -> dict:
    """Optional pool/timeout settings for production PostgreSQL (env-gated)."""
    kwargs: dict = {}
    if settings.db_pool_size is not None and settings.db_pool_size > 0:
        kwargs["pool_size"] = settings.db_pool_size
    if settings.db_max_overflow is not None and settings.db_max_overflow >= 0:
        kwargs["max_overflow"] = settings.db_max_overflow
    if settings.db_pool_pre_ping:
        kwargs["pool_pre_ping"] = True
    return kwargs


def _build_engine():
    database_url = settings.database_url

    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False}
        engine_kwargs = {"connect_args": connect_args}
        if ":memory:" in database_url:
            engine_kwargs["poolclass"] = StaticPool
        engine = create_engine(database_url, **engine_kwargs)
        event.listen(engine, "connect", _enable_sqlite_foreign_keys)
        return engine

    engine = create_engine(database_url, **_postgres_engine_kwargs())
    if settings.db_statement_timeout_ms:
        event.listen(engine, "connect", _apply_postgres_statement_timeout)
    return engine


engine = _build_engine()
SessionLocal = sessionmaker(bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def hot_path_indexes_present() -> dict[str, bool]:
    """Verify expected indexes on wargame hot paths (audit helper / tests)."""
    expected = {
        "ix_game_sessions_user_id": "game_sessions",
        "ix_game_turns_session_id": "game_turns",
    }
    found: dict[str, bool] = {}
    with engine.connect() as conn:
        for index_name, table_name in expected.items():
            if conn.dialect.name == "sqlite":
                rows = conn.execute(text(f"PRAGMA index_list({table_name})")).fetchall()
                names = {row[1] for row in rows}
                found[index_name] = index_name in names
            else:
                row = conn.execute(
                    text(
                        """
                        SELECT 1
                        FROM pg_indexes
                        WHERE schemaname = current_schema()
                          AND tablename = :table
                          AND indexname = :index
                        """
                    ),
                    {"table": table_name, "index": index_name},
                ).first()
                found[index_name] = row is not None
    return found