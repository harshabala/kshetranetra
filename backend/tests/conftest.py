import json
import os
import sqlite3
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import JSON, String, Text, TypeDecorator, event, text
from sqlalchemy.orm import sessionmaker

os.environ["DATABASE_URL"] = "sqlite+pysqlite:///:memory:"
os.environ["JWT_SECRET"] = "test-secret-for-pytest-" + "x" * 48  # >= 64 bytes (HS512-safe)
os.environ["PASSLIB_BUILTIN_BCRYPT"] = "enabled"
os.environ["TESTING"] = "true"

# The autonomous recap-outbox supervisor polls the database from its own
# thread every 15s. The in-memory SQLite engine shares ONE connection, so a
# poll landing in the middle of a test interleaves savepoints with the test's
# own ("no such savepoint" flakes on slow CI runners). Recovery is exercised
# explicitly by tests; keep the background poll from firing during them.
from app.services import recap_recovery as _recap_recovery  # noqa: E402

_recap_recovery.RECAP_RECOVERY_INTERVAL_SECONDS = 3600

# Register uuid.UUID adapter so SQLite can bind UUID values as strings.
sqlite3.register_adapter(uuid.UUID, lambda u: str(u))
sqlite3.register_converter("UUID", lambda b: uuid.UUID(b.decode()))


class SQLiteUUID(TypeDecorator):
    """A UUID type that stores as String(36) in SQLite and auto-coerces uuid.UUID to str."""

    impl = String(36)
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return str(value) if isinstance(value, uuid.UUID) else value
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return uuid.UUID(value) if not isinstance(value, uuid.UUID) else value
        return value


class SQLiteArrayString(TypeDecorator):
    """An ARRAY(String) type that stores as JSON in SQLite and auto-coerces list to/from JSON."""

    impl = JSON
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return json.dumps(value)
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return json.loads(value) if isinstance(value, str) else value
        return value


def _setup_sqlite_tables(engine):
    from app.database import Base
    import app.models  # noqa: F401

    # Replace PostgreSQL-specific column types with SQLite-compatible ones.
    for table in Base.metadata.tables.values():
        for column in table.columns:
            column_type_name = type(column.type).__name__
            if column_type_name == "Geography":
                column.type = Text()
            elif column_type_name == "UUID":
                column.type = SQLiteUUID()
            elif column_type_name in ("JSONB", "JSON"):
                column.type = JSON()
            elif column_type_name == "ARRAY":
                column.type = SQLiteArrayString()

    Base.metadata.create_all(engine)


@pytest.fixture(scope="session", autouse=True)
def _use_test_password_hasher():
    """Avoid bcrypt backend issues in CI/local venv mismatches."""
    from passlib.context import CryptContext
    import app.services.auth_service as auth_module

    auth_module.pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


@pytest.fixture(scope="session")
def engine():
    from app.database import engine as db_engine
    _setup_sqlite_tables(db_engine)
    yield db_engine
    from app.database import Base
    with db_engine.begin() as conn:
        if conn.dialect.name == "sqlite":
            conn.execute(text("PRAGMA foreign_keys=OFF"))
        Base.metadata.drop_all(bind=conn)


@pytest.fixture
def db(engine):
    connection = engine.connect()
    transaction = connection.begin()
    Session = sessionmaker(bind=connection)
    session = Session()
    yield session
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture(scope="session")
def client(engine):
    from app.main import app

    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def _isolate_client_cookies(client):
    """Prevent HttpOnly auth cookies from leaking between tests."""
    client.cookies.clear()
    yield
    client.cookies.clear()


@pytest.fixture
def client_db(client, db, monkeypatch):
    """Session-scoped TestClient with per-test DB override (avoids per-test app spin-up).

    Background jobs and services open their own ``SessionLocal()`` sessions.
    The in-memory SQLite engine uses a single shared DBAPI connection, so a
    pool reset from one of those sessions would issue ROLLBACK on the very
    connection that holds this test's outer transaction and silently wipe the
    rows the test created. Bind those sessions to the test connection inside a
    savepoint instead, which mirrors production (separate sessions that see
    committed data) without breaking per-test isolation.
    """
    import sys

    import app.database as database_module
    from app.main import app
    from app.database import get_db

    original_session_local = database_module.SessionLocal
    scoped_session_local = sessionmaker(
        bind=db.get_bind(), join_transaction_mode="create_savepoint"
    )
    for module in list(sys.modules.values()):
        name = getattr(module, "__name__", "") or ""
        if not (name == "app" or name.startswith("app.")):
            continue
        if getattr(module, "SessionLocal", None) is original_session_local:
            monkeypatch.setattr(module, "SessionLocal", scoped_session_local)

    def _request_session():
        # Each request gets its own session, like production, joined to the
        # test transaction through a savepoint so a route's rollback() only
        # undoes that request's work.
        session = scoped_session_local()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = _request_session
    yield client
    app.dependency_overrides.clear()


@pytest.fixture
def auth_headers(client):
    """Register a test user and return Authorization headers."""
    return _register_test_user(client)["headers"]


@pytest.fixture
def auth_user(client):
    """Register a test user; returns headers dict and user_id UUID."""
    return _register_test_user(client)


@pytest.fixture
def admin_headers(client):
    """Register a user and promote to admin for admin API tests."""
    from app.database import SessionLocal
    from app.models.user import User

    reg = _register_test_user(client)
    db = SessionLocal()
    try:
        user = db.get(User, reg["user_id"])
        user.role = "admin"
        db.commit()
    finally:
        db.close()
    return reg["headers"]


def ensure_user(db, user_id: uuid.UUID | None = None) -> uuid.UUID:
    """Insert a users row when tests need FK-safe user_id values."""
    from app.models.user import User
    from app.services.auth_service import AuthService

    uid = user_id or uuid.uuid4()
    if db.get(User, uid) is not None:
        return uid
    user = User(
        id=uid,
        email=f"fixture-{uid.hex[:8]}@test.local",
        hashed_password=AuthService.hash_password("testpassword123"),
        display_name="Test User",
        role="user",
    )
    db.add(user)
    db.flush()
    return uid


def ensure_country(db, country_id: uuid.UUID | None = None) -> uuid.UUID:
    """Insert a countries row when tests need FK-safe country_id values."""
    from app.models.country import Country

    cid = country_id or uuid.uuid4()
    if db.get(Country, cid) is not None:
        return cid
    country = Country(
        id=cid,
        name="Test Country",
        iso_code=f"T{cid.hex[:2].upper()}",
        is_current=True,
    )
    db.add(country)
    db.flush()
    return cid


def auth_headers_for_token(token: str) -> dict[str, str]:
    """Build auth headers using both Bearer and Cookie (cookie takes precedence server-side)."""
    return {
        "Authorization": f"Bearer {token}",
        "Cookie": f"kshetra_token={token}",
    }


def _register_test_user(client):
    email = f"test-{uuid.uuid4().hex[:8]}@example.com"
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "testpassword123",
            "display_name": "Test User",
            "accept_terms": True,
        },
    )
    assert response.status_code == 200, response.text
    data = response.json()
    token = data["access_token"]
    return {
        "headers": auth_headers_for_token(token),
        "user_id": uuid.UUID(data["user_id"]),
        "token": token,
    }

@pytest.fixture(autouse=True)
def _clear_settings_reachability_cache():
    """Public settings status caches provider pings; keep tests independent."""
    from app.routers.settings import clear_reachability_cache

    clear_reachability_cache()
    yield
    clear_reachability_cache()


def ws_ticket_for(client, auth: dict) -> str:
    """Issue a single-use WebSocket ticket for a registered test user."""
    response = client.post(
        "/api/auth/ws-ticket",
        headers={"Authorization": auth["headers"]["Authorization"]},
    )
    assert response.status_code == 200, response.text
    return response.json()["ticket"]


@pytest.fixture(autouse=True)
def _disable_global_spend_breakers(monkeypatch):
    """Service-wide daily caps sum usage across the whole (shared) test DB,
    which would make unrelated tests order-dependent. Tests that exercise the
    breakers set the caps explicitly."""
    monkeypatch.setattr("app.config.settings.global_daily_llm_calls_cap", 0)
    monkeypatch.setattr("app.config.settings.global_daily_image_gens_cap", 0)
    monkeypatch.setattr("app.config.settings.global_daily_video_gens_cap", 0)
