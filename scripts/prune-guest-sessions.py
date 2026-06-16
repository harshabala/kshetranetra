#!/usr/bin/env python3
"""Prune stale guest wargame sessions and orphaned guest users.

Guest accounts are created via ``POST /api/auth/dev-guest`` (development) or
future anonymous play flows. This script removes old ``game_sessions`` for users
with ``role='guest'`` and optionally deletes guest users with no remaining sessions.

Usage:
    python scripts/prune-guest-sessions.py [--dry-run] [--days 30]

Environment:
    DATABASE_URL or DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME

Cron example (weekly, Sunday 03:00 UTC):
    0 3 * * 0 cd /app && python scripts/prune-guest-sessions.py --days 30 >> /var/log/kshetranetra-prune.log 2>&1
"""

from __future__ import annotations

import argparse
import os
import sys
from datetime import UTC, datetime, timedelta
from pathlib import Path

# Allow running from repo root without installing the package.
BACKEND_ROOT = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from sqlalchemy import delete, select  # noqa: E402

from app.database import SessionLocal  # noqa: E402
from app.models.game_session import GameSession  # noqa: E402
from app.models.user import User  # noqa: E402


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Prune stale guest wargame data")
    parser.add_argument(
        "--days",
        type=int,
        default=int(os.getenv("GUEST_SESSION_RETENTION_DAYS", "30")),
        help="Delete guest sessions older than this many days (default: 30)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Report counts without deleting",
    )
    parser.add_argument(
        "--delete-empty-guests",
        action="store_true",
        default=True,
        help="Remove guest users with zero sessions after prune (default: true)",
    )
    return parser.parse_args()


def main() -> int:
    args = _parse_args()
    cutoff = datetime.now(UTC) - timedelta(days=max(1, args.days))
    db = SessionLocal()
    try:
        guest_ids = [
            row[0]
            for row in db.execute(
                select(User.id).where(User.role == "guest")
            ).all()
        ]
        if not guest_ids:
            print("No guest users found — nothing to prune.")
            return 0

        stale_session_ids = [
            row[0]
            for row in db.execute(
                select(GameSession.id).where(
                    GameSession.user_id.in_(guest_ids),
                    GameSession.updated_at < cutoff,
                )
            ).all()
        ]

        print(
            f"Guest users: {len(guest_ids)} | "
            f"stale sessions (>{args.days}d): {len(stale_session_ids)} | "
            f"cutoff: {cutoff.isoformat()}"
        )

        if args.dry_run:
            print("Dry run — no rows deleted.")
            return 0

        if stale_session_ids:
            db.execute(delete(GameSession).where(GameSession.id.in_(stale_session_ids)))

        deleted_guests = 0
        if args.delete_empty_guests:
            for guest_id in guest_ids:
                remaining = db.execute(
                    select(GameSession.id)
                    .where(GameSession.user_id == guest_id)
                    .limit(1)
                ).first()
                if remaining is None:
                    db.execute(delete(User).where(User.id == guest_id))
                    deleted_guests += 1

        db.commit()
        print(
            f"Deleted {len(stale_session_ids)} guest sessions; "
            f"removed {deleted_guests} empty guest users."
        )
        return 0
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())