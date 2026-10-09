"""Liveness and readiness probes.

/api/livez  — is the process up? Always 200, no dependency checks.
/api/readyz — is this instance ready to serve traffic?
              Checks DB connectivity, Redis availability, and Alembic migration currency.
              Returns 503 with failed-check detail when not ready.
              LLM provider status is informational in development and mandatory
              in production.
"""
from __future__ import annotations

import logging
import os
from concurrent.futures import ThreadPoolExecutor, TimeoutError
from typing import Any

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_redis_url, settings
from app.database import get_db
from app.services.object_storage import check_object_storage_access, is_object_storage_enabled

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])
REDIS_PROBE_TIMEOUT_SECONDS = 1.0
LLM_PROBE_TIMEOUT_SECONDS = 5.0
REDIS_UNAVAILABLE_ERROR = {
    "code": "redis_unavailable",
    "message": "Redis is unavailable",
}
DATABASE_UNAVAILABLE_ERROR = {
    "code": "database_unavailable",
    "message": "Database is unavailable",
}
LLM_UNAVAILABLE_ERROR = {
    "code": "llm_unavailable",
    "message": "LLM provider is unavailable",
}
OBJECT_STORAGE_UNAVAILABLE_ERROR = {
    "code": "object_storage_unavailable",
    "message": "Durable object storage is unavailable",
}


def _is_production() -> bool:
    return (
        settings.environment.lower() == "production"
        or os.getenv("ENVIRONMENT", "").strip().lower() == "production"
    )


def _configured_redis_url() -> str:
    return get_redis_url()


# ---------------------------------------------------------------------------
# /api/livez
# ---------------------------------------------------------------------------

@router.get("/livez")
def livez() -> dict[str, str]:
    """Liveness probe — process is up. Always returns 200."""
    return {
        "status": "alive",
        "version": settings.app_version,
        "environment": settings.environment,
    }


# ---------------------------------------------------------------------------
# Migration check helper
# ---------------------------------------------------------------------------

def _check_migrations(db: Session) -> tuple[bool, str | None]:
    """Compare DB current revision to Alembic head.

    Returns (is_current, detail_message_or_None).
    Never raises — defensive against SQLite/missing alembic_version table.
    """
    is_testing = os.getenv("TESTING") == "true"
    try:
        from alembic.runtime.migration import MigrationContext
        from alembic.script import ScriptDirectory
        from alembic.config import Config as AlembicConfig

        # Locate alembic.ini relative to the backend root.
        ini_path = os.path.join(os.path.dirname(__file__), "..", "..", "alembic.ini")
        ini_path = os.path.normpath(ini_path)
        if not os.path.exists(ini_path):
            detail = "alembic.ini not found"
            if _is_production():
                logger.error("%s at %s", detail, ini_path)
                return False, detail
            logger.warning("%s at %s — skipping migration check", detail, ini_path)
            return True, None  # soft pass

        cfg = AlembicConfig(ini_path)
        script = ScriptDirectory.from_config(cfg)
        heads = set(script.get_heads())

        # In TESTING mode (SQLite in-memory) there is no alembic_version table.
        # Treat as current to avoid false 503s.
        if is_testing:
            return True, None

        conn = db.connection()
        mc = MigrationContext.configure(conn)
        current = set(mc.get_current_heads())

        if current == heads:
            return True, None
        return False, f"DB at {current or 'base'}, head is {heads}"
    except Exception as exc:
        if _is_production():
            logger.error("Migration check failed closed in production: %s", exc)
            return False, "migration check failed"
        logger.warning("Migration check error (treating as soft-pass): %s", exc)
        return True, None


# ---------------------------------------------------------------------------
# LLM provider reachability
# ---------------------------------------------------------------------------

def _llm_reachable() -> dict[str, Any]:
    """Return stable public reachability data and log provider details privately."""
    try:
        from app.services.llm_runtime_config import get_resolved_config
        from app.routers.settings import check_provider_reachable

        cfg = get_resolved_config()
        if cfg.provider == "composer":
            from app.services.llm_health import get_cached_generation_status

            reachable, error = get_cached_generation_status()
            if reachable is None and _is_production():
                reachable, error = _bounded_composer_probe()
            if error:
                logger.warning("LLM readiness check failed: %s", error)
            return {
                "reachable": reachable,
                "error": None if reachable is True or not error else dict(LLM_UNAVAILABLE_ERROR),
                "provider": cfg.provider,
            }
        ok, err = check_provider_reachable(
            cfg.provider,
            cfg.model,
            cfg.api_key_primary or "",
            cfg.base_url,
        )
        if not ok:
            logger.warning("LLM readiness check failed: %s", err or "provider unreachable")
        return {
            "reachable": ok,
            "error": None if ok else dict(LLM_UNAVAILABLE_ERROR),
            "provider": cfg.provider,
        }
    except Exception as exc:
        logger.warning("LLM readiness check failed: %s", exc, exc_info=True)
        return {
            "reachable": False,
            "error": dict(LLM_UNAVAILABLE_ERROR),
            "provider": "unknown",
        }


def _bounded_composer_probe() -> tuple[bool, str | None]:
    """Run the Composer generation probe without allowing readiness to hang."""
    from app.services.llm_health import probe_llm_generation

    executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix="llm-ready")
    future = executor.submit(probe_llm_generation, bypass_cache=True)
    try:
        return future.result(timeout=LLM_PROBE_TIMEOUT_SECONDS)
    except TimeoutError:
        logger.error(
            "Composer readiness probe exceeded %.1fs",
            LLM_PROBE_TIMEOUT_SECONDS,
        )
        return False, "LLM readiness probe timed out"
    except Exception as exc:
        logger.warning("Composer readiness probe failed: %s", exc, exc_info=True)
        return False, str(exc)
    finally:
        executor.shutdown(wait=False, cancel_futures=True)


def _public_llm_status(status: dict[str, Any]) -> dict[str, Any]:
    """Defensively remove provider exception details at the HTTP boundary."""
    public_status = dict(status)
    error = public_status.get("error")
    if error is not None and error != LLM_UNAVAILABLE_ERROR:
        logger.warning("LLM readiness status contained a private error: %s", error)
        public_status["error"] = dict(LLM_UNAVAILABLE_ERROR)
    elif public_status.get("reachable") is False:
        public_status["error"] = dict(LLM_UNAVAILABLE_ERROR)
    return public_status


def _check_redis() -> tuple[bool, dict[str, str] | None]:
    """Ping configured Redis with bounded socket timeouts and never raise."""
    redis_url = _configured_redis_url()
    if not redis_url:
        return True, None

    client = None
    try:
        from redis import Redis

        client = Redis.from_url(
            redis_url,
            socket_connect_timeout=REDIS_PROBE_TIMEOUT_SECONDS,
            socket_timeout=REDIS_PROBE_TIMEOUT_SECONDS,
        )
        client.ping()
        return True, None
    except Exception as exc:
        logger.warning("Redis readiness check failed: %s", exc, exc_info=True)
        return False, dict(REDIS_UNAVAILABLE_ERROR)
    finally:
        if client is not None:
            try:
                client.close()
            except Exception:
                logger.debug("Failed to close Redis readiness client", exc_info=True)


# ---------------------------------------------------------------------------
# /api/readyz
# ---------------------------------------------------------------------------

@router.get("/readyz")
def readyz(db: Session = Depends(get_db)) -> JSONResponse:
    """Readiness probe — checks DB connectivity and migration currency.

    Returns 200 if ready, 503 with failed-check details if not.
    LLM provider status is informational in development and causes a 503 in
    production when unreachable.
    """
    checks: dict[str, Any] = {}
    failed: list[str] = []

    # --- 1. DB connectivity ---
    try:
        db.execute(text("SELECT 1"))
        db.commit()
        checks["database"] = {"ok": True}
    except Exception as exc:
        db.rollback()
        logger.error("Database readiness check failed: %s", exc, exc_info=True)
        checks["database"] = {
            "ok": False,
            "error": dict(DATABASE_UNAVAILABLE_ERROR),
        }
        failed.append("database")

    # --- 2. Migrations (only if DB is up) ---
    if "database" not in failed:
        ok, detail = _check_migrations(db)
        checks["migrations"] = {"ok": ok, "detail": detail}
        if not ok:
            failed.append("migrations")
    else:
        checks["migrations"] = {"ok": None, "detail": "skipped (DB unavailable)"}

    # --- 3. Redis (mandatory when configured, and always mandatory in production) ---
    redis_url = _configured_redis_url()
    if not redis_url and _is_production():
        checks["redis"] = {
            "ok": False,
            "configured": False,
            "detail": "REDIS_URL is required in production",
        }
        failed.append("redis")
    elif not redis_url:
        checks["redis"] = {
            "ok": True,
            "configured": False,
            "detail": "not configured; using in-memory fallback",
        }
    else:
        redis_ok, redis_detail = _check_redis()
        checks["redis"] = {"ok": redis_ok, "detail": redis_detail}
        if not redis_ok:
            failed.append("redis")

    # --- 4. LLM provider (mandatory in production, informational in development) ---
    checks["llm"] = _public_llm_status(_llm_reachable())
    if _is_production() and checks["llm"].get("reachable") is not True:
        failed.append("llm")

    # Development may intentionally use local generated media. A configured
    # bucket is checked in every environment, while production requires it.
    storage_configured = is_object_storage_enabled()
    if _is_production() or storage_configured:
        storage_ok, _storage_error = check_object_storage_access()
        checks["object_storage"] = {
            "ok": storage_ok,
            "configured": storage_configured,
            "error": None if storage_ok else dict(OBJECT_STORAGE_UNAVAILABLE_ERROR),
        }
        if not storage_ok:
            failed.append("object_storage")
    else:
        checks["object_storage"] = {
            "ok": True,
            "configured": False,
            "detail": "not configured; using local development fallback",
        }

    if failed:
        body = {
            "status": "not_ready",
            "failed": failed,
            "checks": checks,
            "version": settings.app_version,
            "environment": settings.environment,
        }
        return JSONResponse(status_code=503, content=body)

    return JSONResponse(
        status_code=200,
        content={
            "status": "ready",
            "checks": checks,
            "version": settings.app_version,
            "environment": settings.environment,
        },
    )
