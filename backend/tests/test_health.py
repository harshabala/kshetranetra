"""Tests for liveness (/api/livez) and readiness (/api/readyz) probes."""
import sys
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from sqlalchemy.exc import OperationalError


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


def test_readyz_llm_failure_is_optional_in_development(client, monkeypatch):
    """Development keeps the no-LLM fallback available."""
    from app.routers import health

    monkeypatch.setattr(health.settings, "environment", "development")
    with patch("app.routers.health._llm_reachable", return_value={"reachable": False, "error": "no key"}):
        response = client.get("/api/readyz")
    assert response.status_code == 200
    assert response.json()["checks"]["llm"]["error"] == {
        "code": "llm_unavailable",
        "message": "LLM provider is unavailable",
    }
    assert "no key" not in response.text


def test_readyz_llm_failure_is_503_in_production(client, monkeypatch):
    """Production readiness must fail closed when the configured LLM is unreachable."""
    from app.routers import health

    monkeypatch.setattr(health.settings, "environment", "production")
    monkeypatch.setattr(health.settings, "redis_url", "redis://:secret@redis:6379/0")
    with (
        patch.object(health, "_check_redis", return_value=(True, None)),
        patch.object(
            health,
            "_llm_reachable",
            return_value={
                "reachable": False,
                "error": dict(health.LLM_UNAVAILABLE_ERROR),
                "provider": "ollama",
            },
        ),
    ):
        response = client.get("/api/readyz")

    assert response.status_code == 503
    body = response.json()
    assert "llm" in body["failed"]
    assert body["checks"]["llm"]["error"] == health.LLM_UNAVAILABLE_ERROR


def test_readyz_object_storage_failure_is_503_in_production(client, monkeypatch):
    from app.routers import health

    monkeypatch.setattr(health.settings, "environment", "production")
    monkeypatch.setattr(health.settings, "redis_url", "redis://:secret@redis:6379/0")
    monkeypatch.setattr(health.settings, "s3_bucket", "media")
    with (
        patch.object(health, "_check_redis", return_value=(True, None)),
        patch.object(
            health,
            "_llm_reachable",
            return_value={"reachable": True, "error": None, "provider": "ollama"},
        ),
        patch.object(health, "check_object_storage_access", return_value=(False, "unavailable")),
    ):
        response = client.get("/api/readyz")

    assert response.status_code == 503
    body = response.json()
    assert "object_storage" in body["failed"]
    assert body["checks"]["object_storage"]["error"] == health.OBJECT_STORAGE_UNAVAILABLE_ERROR


def test_readyz_503_when_configured_redis_unavailable(client, monkeypatch):
    """Configured Redis is mandatory for readiness, even when the DB is healthy."""
    from app.routers import health

    monkeypatch.setattr(health.settings, "redis_url", "redis://:secret@redis:6379/0")
    with (
        patch.object(
            health,
            "_check_redis",
            return_value=(
                False,
                {"code": "redis_unavailable", "message": "Redis is unavailable"},
            ),
            create=True,
        ),
        patch.object(health, "_llm_reachable", return_value={"reachable": None}),
    ):
        response = client.get("/api/readyz")

    assert response.status_code == 503
    body = response.json()
    assert "redis" in body["failed"]
    assert body["checks"]["redis"] == {
        "ok": False,
        "detail": {"code": "redis_unavailable", "message": "Redis is unavailable"},
    }


def test_redis_probe_redacts_exception_from_public_detail_and_logs_it(monkeypatch, caplog):
    from app.routers import health

    raw_error = "AUTH failed for password=redis-secret#raw"
    client = MagicMock()
    client.ping.side_effect = RuntimeError(raw_error)
    fake_redis_module = SimpleNamespace(
        Redis=SimpleNamespace(from_url=MagicMock(return_value=client))
    )
    monkeypatch.setattr(health, "_configured_redis_url", lambda: "redis://redis:6379/0")

    with patch.dict(sys.modules, {"redis": fake_redis_module}):
        with caplog.at_level("WARNING", logger="app.routers.health"):
            ok, detail = health._check_redis()

    assert ok is False
    assert detail == {"code": "redis_unavailable", "message": "Redis is unavailable"}
    assert raw_error not in str(detail)
    assert raw_error in caplog.text


def test_readyz_reports_development_redis_fallback(client, monkeypatch):
    """No Redis URL keeps the documented in-memory development fallback available."""
    from app.routers import health

    monkeypatch.setattr(health.settings, "redis_url", "")
    with patch.object(health, "_llm_reachable", return_value={"reachable": None}):
        body = client.get("/api/readyz").json()

    assert body["status"] == "ready"
    assert body["checks"]["redis"] == {
        "ok": True,
        "configured": False,
        "detail": "not configured; using in-memory fallback",
    }


def test_readyz_503_when_production_redis_is_missing(client, monkeypatch):
    """Production readiness fails closed when the mandatory Redis URL is absent."""
    from app.routers import health

    monkeypatch.setattr(health.settings, "environment", "production")
    monkeypatch.setattr(health.settings, "redis_url", "")
    monkeypatch.delenv("REDIS_URL", raising=False)
    with patch.object(health, "_llm_reachable", return_value={"reachable": None}):
        response = client.get("/api/readyz")

    assert response.status_code == 503
    body = response.json()
    assert body["checks"]["redis"] == {
        "ok": False,
        "configured": False,
        "detail": "REDIS_URL is required in production",
    }
    assert "redis" in body["failed"]


# ---------------------------------------------------------------------------
# Readiness — DB unavailable → 503
# ---------------------------------------------------------------------------

def test_readyz_503_when_db_unavailable(client, caplog):
    """Simulate a DB failure: readyz must return 503."""
    from app.main import app
    from app.database import get_db

    raw_error = "DB password=database-secret#raw"

    def broken_db():
        mock = MagicMock()
        mock.execute.side_effect = OperationalError(raw_error, None, None)
        mock.rollback.return_value = None
        yield mock

    app.dependency_overrides[get_db] = broken_db
    try:
        with patch("app.routers.health._llm_reachable", return_value={"reachable": None}):
            with caplog.at_level("ERROR", logger="app.routers.health"):
                response = client.get("/api/readyz")
        assert response.status_code == 503
        body = response.json()
        assert body["status"] == "not_ready"
        assert "database" in body["failed"]
        assert body["checks"]["database"]["error"] == {
            "code": "database_unavailable",
            "message": "Database is unavailable",
        }
        assert raw_error not in str(body)
        assert raw_error in caplog.text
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


def test_llm_readiness_redacts_provider_exception_and_logs_it(monkeypatch, caplog):
    """Provider details stay in server logs, never in the readiness body."""
    from app.routers import health
    from app.services import llm_runtime_config

    raw_error = "connection failed for api-key=llm-secret#raw"
    monkeypatch.setattr(
        llm_runtime_config,
        "get_resolved_config",
        lambda: (_ for _ in ()).throw(RuntimeError(raw_error)),
    )

    with caplog.at_level("WARNING", logger="app.routers.health"):
        result = health._llm_reachable()

    assert result["error"] == health.LLM_UNAVAILABLE_ERROR
    assert raw_error not in str(result)
    assert raw_error in caplog.text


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


def test_migration_check_fails_closed_on_exception_in_production(monkeypatch):
    """A production migration probe error must not produce a false-ready result."""
    from app.routers import health

    monkeypatch.delenv("TESTING", raising=False)
    monkeypatch.setattr(health.settings, "environment", "production")
    with (
        patch.object(health.os.path, "exists", return_value=True),
        patch("alembic.script.ScriptDirectory.from_config", side_effect=RuntimeError("boom")),
    ):
        ok, detail = health._check_migrations(MagicMock())

    assert ok is False
    assert detail == "migration check failed"


def test_llm_readiness_does_not_run_composer_generation(monkeypatch):
    """Development keeps Composer's cached informational readiness behavior."""
    from app.routers import health
    from app.routers import settings as settings_router
    from app.services import llm_health, llm_runtime_config

    monkeypatch.setattr(health.settings, "environment", "development")
    cfg = SimpleNamespace(
        provider="composer",
        model="composer-model",
        api_key_primary="",
        base_url=None,
    )
    monkeypatch.setattr(llm_runtime_config, "get_resolved_config", lambda: cfg)
    monkeypatch.setattr(llm_health, "get_cached_generation_status", lambda: (None, None))

    def fail_if_called(*_args, **_kwargs):
        raise AssertionError("readiness attempted an LLM generation probe")

    monkeypatch.setattr(settings_router, "check_provider_reachable", fail_if_called)

    result = health._llm_reachable()

    assert result["provider"] == "composer"
    assert result["reachable"] is None


def test_production_composer_readiness_populates_cold_cache(monkeypatch):
    """Production readiness performs a bounded probe when the cache is cold."""
    from app.routers import health
    from app.services import llm_health, llm_runtime_config

    cfg = SimpleNamespace(
        provider="composer",
        model="composer-model",
        api_key_primary="",
        base_url=None,
    )
    monkeypatch.setattr(health.settings, "environment", "production")
    monkeypatch.setattr(llm_runtime_config, "get_resolved_config", lambda: cfg)
    monkeypatch.setattr(llm_health, "get_cached_generation_status", lambda: (None, None))
    with patch.object(
        health,
        "_bounded_composer_probe",
        return_value=(True, None),
    ) as probe:
        result = health._llm_reachable()

    assert result == {"reachable": True, "error": None, "provider": "composer"}
    probe.assert_called_once_with()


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
