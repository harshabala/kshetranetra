"""Liveness and readiness probes.

/api/livez  — is the process up? Always 200, no dependency checks.
/api/readyz — is this instance ready to serve traffic?
              Checks DB connectivity and Alembic migration currency.
              Returns 503 with failed-check detail when not ready.
              LLM provider status is included for observability only
              and never causes a 503.
"""
from __future__ import annotations

import logging
import os
from typing import Any

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])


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
    Never raises — migration-check failures are reported as not ready.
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
            message = "alembic.ini not found; migration state is unknown"
            if is_testing:
                # The SQLite test harness intentionally does not copy the
                # application migration config into its temporary database.
                logger.debug("%s at %s", message, ini_path)
                return True, None
            logger.error("%s", message)
            return False, message

        cfg = AlembicConfig(ini_path)
        # `script_location` in the checked-in config is intentionally relative
        # for the CLI. Resolve it here so the probe behaves the same whether
        # the process starts from `/app`, `backend/`, or the repository root.
        cfg.set_main_option(
            "script_location",
            os.path.join(os.path.dirname(ini_path), "alembic"),
        )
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
        # A migration check that cannot establish schema currency is unsafe to
        # treat as healthy. Keep the detailed exception in logs while returning
        # only its type to the probe response.
        logger.exception("Migration check failed closed: %s", exc)
        return False, f"migration check error: {type(exc).__name__}"


# ---------------------------------------------------------------------------
# LLM provider reachability (informational only)
# ---------------------------------------------------------------------------

def _llm_reachable() -> dict[str, Any]:
    """Non-blocking LLM reachability info. Never raises."""
    try:
        from app.services.llm_runtime_config import get_resolved_config
        from app.routers.settings import check_provider_reachable

        cfg = get_resolved_config()
        ok, err = check_provider_reachable(
            cfg.provider,
            cfg.model,
            cfg.api_key_primary or "",
            cfg.base_url,
        )
        return {"reachable": ok, "error": err, "provider": cfg.provider}
    except Exception as exc:
        logger.debug("LLM reachability check failed: %s", exc)
        return {"reachable": False, "error": str(exc)}


# ---------------------------------------------------------------------------
# /api/readyz
# ---------------------------------------------------------------------------

@router.get("/readyz")
def readyz(db: Session = Depends(get_db)) -> JSONResponse:
    """Readiness probe — checks DB connectivity and migration currency.

    Returns 200 if ready, 503 with failed-check details if not.
    LLM provider status is informational and never causes a 503.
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
        checks["database"] = {"ok": False, "error": str(exc)}
        failed.append("database")

    # --- 2. Migrations (only if DB is up) ---
    if "database" not in failed:
        try:
            ok, detail = _check_migrations(db)
        except Exception as exc:  # pragma: no cover - defensive boundary
            # Keep readiness fail-closed even if a future helper change leaks
            # an exception past its own defensive boundary.
            logger.exception("Migration check raised unexpectedly: %s", exc)
            ok, detail = False, f"migration check error: {type(exc).__name__}"
        checks["migrations"] = {"ok": ok, "detail": detail}
        if not ok:
            failed.append("migrations")
    else:
        checks["migrations"] = {"ok": None, "detail": "skipped (DB unavailable)"}

    # --- 3. LLM provider (informational only) ---
    checks["llm"] = _llm_reachable()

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
