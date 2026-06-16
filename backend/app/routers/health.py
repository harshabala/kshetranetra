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
            logger.warning("alembic.ini not found at %s — skipping migration check", ini_path)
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
        # Defensive: any failure in the migration check is a soft warning, not a
        # hard fail, so we don't accidentally 503 healthy instances.
        logger.warning("Migration check error (treating as soft-pass): %s", exc)
        return True, None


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
            cfg["provider"],
            cfg["model"],
            cfg.get("api_key") or "",
            cfg.get("base_url"),
        )
        return {"reachable": ok, "error": err, "provider": cfg["provider"]}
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
        ok, detail = _check_migrations(db)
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
