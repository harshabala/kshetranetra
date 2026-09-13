"""Tests for liveness (/api/livez) and readiness (/api/readyz) probes."""
from unittest.mock import MagicMock, patch

from sqlalchemy.exc import OperationalError

from app.routers.health import _check_migrations


# ---------------------------------------------------------------------------
# Liveness
# ---------------------------------------------------------------------------

def test_livez_always_200(client):
    response = client.get("/api/livez")
    assert response.status_code == 200


def test_livez_body_keys(client):
    body = client.get("/api/livez").json()
    assert body["status"] == "alive"
    assert "version" in body
    assert "environment" in body


# ---------------------------------------------------------------------------
# Readiness — happy path (SQLite in-memory = DB up, migration check soft-passes)
# ---------------------------------------------------------------------------

def test_readyz_200_when_db_up(client):
    response = client.get("/api/readyz")
    assert response.status_code == 200


def test_readyz_body_keys(client):
    body = client.get("/api/readyz").json()
    assert body["status"] == "ready"
    assert "checks" in body
    assert "version" in body
    assert "environment" in body


def test_readyz_checks_structure(client):
    body = client.get("/api/readyz").json()
    checks = body["checks"]
    assert "database" in checks
    assert "migrations" in checks
    assert "llm" in checks
    assert checks["database"]["ok"] is True


def test_readyz_llm_never_causes_503(client):
    """Even when LLM is not reachable, readyz must not return 503."""
    with patch("app.routers.health._llm_reachable", return_value={"reachable": False, "error": "no key"}):
        response = client.get("/api/readyz")
    assert response.status_code == 200


# ---------------------------------------------------------------------------
# Readiness — DB unavailable → 503
# ---------------------------------------------------------------------------

def test_readyz_503_when_db_unavailable(client):
    """Simulate a DB failure: readyz must return 503."""
    from app.main import app
    from app.database import get_db

    def broken_db():
        mock = MagicMock()
        mock.execute.side_effect = OperationalError("DB down", None, None)
        mock.rollback.return_value = None
        yield mock

    app.dependency_overrides[get_db] = broken_db
    try:
        response = client.get("/api/readyz")
        assert response.status_code == 503
        body = response.json()
        assert body["status"] == "not_ready"
        assert "database" in body["failed"]
    finally:
        app.dependency_overrides.pop(get_db, None)


def test_readyz_503_body_has_failed_list(client):
    """Failed list must identify 'database' when DB is down."""
    from app.main import app
    from app.database import get_db

    def broken_db():
        mock = MagicMock()
        mock.execute.side_effect = OperationalError("down", None, None)
        mock.rollback.return_value = None
        yield mock

    app.dependency_overrides[get_db] = broken_db
    try:
        body = client.get("/api/readyz").json()
        assert "database" in body.get("failed", [])
    finally:
        app.dependency_overrides.pop(get_db, None)


# ---------------------------------------------------------------------------
# Readiness — migrations behind → 503
# ---------------------------------------------------------------------------

def test_readyz_503_when_migrations_behind(client):
    """If migration check returns not-current, readyz must 503."""
    with patch("app.routers.health._check_migrations", return_value=(False, "DB at base, head is {'abc123'}")):
        response = client.get("/api/readyz")
    assert response.status_code == 503
    body = response.json()
    assert "migrations" in body["failed"]


def test_readyz_503_when_migration_check_errors(client):
    """An unexpected migration-check error must fail closed, not report ready."""
    with patch(
        "app.routers.health._check_migrations",
        side_effect=RuntimeError("migration metadata unavailable"),
    ):
        response = client.get("/api/readyz")

    assert response.status_code == 503
    body = response.json()
    assert body["checks"]["migrations"]["ok"] is False
    assert "migrations" in body["failed"]


def test_migration_check_missing_config_fails_closed(monkeypatch):
    """A production process must not pass readiness without migration metadata."""
    monkeypatch.delenv("TESTING", raising=False)
    with patch("app.routers.health.os.path.exists", return_value=False):
        ok, detail = _check_migrations(MagicMock())

    assert ok is False
    assert detail == "alembic.ini not found; migration state is unknown"


# ---------------------------------------------------------------------------
# Backward compatibility: /api/health still works
# ---------------------------------------------------------------------------

def test_health_endpoint_still_works(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] in ("online", "degraded")
    assert body["database"] in ("connected", "disconnected")
    assert "version" in body
    assert "environment" in body
