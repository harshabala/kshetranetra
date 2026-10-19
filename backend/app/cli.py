"""Operator CLI.

    python -m app.cli create-smoke-user --email smoke@example.com

The password is read from the SMOKE_USER_PASSWORD environment variable or,
if that is unset, from stdin (hidden prompt on a TTY). It is never accepted
on the command line, where it would land in shell history and process lists.
Re-running the command rotates the password and revokes existing tokens.
"""

from __future__ import annotations

import argparse
import getpass
import os
import sys
from datetime import datetime, timezone

from pydantic import EmailStr, TypeAdapter, ValidationError

MIN_SMOKE_PASSWORD_LENGTH = 20
PASSWORD_ENV_VAR = "SMOKE_USER_PASSWORD"


class CliError(Exception):
    pass


def _read_password(stdin=None) -> str:
    stdin = stdin or sys.stdin
    password = os.environ.get(PASSWORD_ENV_VAR)
    if password is None:
        if stdin.isatty():
            password = getpass.getpass("Smoke account password: ")
        else:
            password = stdin.readline().rstrip("\r\n")
    if len(password) < MIN_SMOKE_PASSWORD_LENGTH:
        raise CliError(
            f"password must be at least {MIN_SMOKE_PASSWORD_LENGTH} characters "
            f"(set {PASSWORD_ENV_VAR} or pipe it on stdin)"
        )
    return password


def create_smoke_user(email: str, password: str, db=None) -> tuple[str, bool]:
    """Create or rotate the smoke account. Returns (user_id, created)."""
    from app.database import SessionLocal
    from app.models.user import User
    from app.services.auth_service import AuthService
    from app.services.deploy_smoke import SMOKE_ROLE

    try:
        email = str(TypeAdapter(EmailStr).validate_python(email)).lower()
    except ValidationError as exc:
        raise CliError(f"invalid email: {email!r}") from exc

    own_session = db is None
    db = db or SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        created = user is None
        if created:
            user = User(email=email, display_name="Deploy smoke", role=SMOKE_ROLE)
            db.add(user)
        elif user.role != SMOKE_ROLE:
            # Never repurpose (or downgrade) a real or admin account.
            raise CliError(
                f"{email} already exists with role {user.role!r}; choose another email"
            )
        user.hashed_password = AuthService.hash_password(password)
        user.is_active = True
        user.email_verified_at = user.email_verified_at or datetime.now(timezone.utc).replace(tzinfo=None)
        user.failed_login_count = 0
        user.locked_until = None
        # Rotation revokes any token minted with the previous password.
        user.token_version = (user.token_version or 0) + (0 if created else 1)
        db.commit()
        return str(user.id), created
    except Exception:
        db.rollback()
        raise
    finally:
        if own_session:
            db.close()


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    smoke = sub.add_parser(
        "create-smoke-user",
        help="Create or rotate the least-privilege deploy smoke account",
    )
    smoke.add_argument("--email", required=True)
    args = parser.parse_args(argv)

    try:
        if args.command == "create-smoke-user":
            password = _read_password()
            user_id, created = create_smoke_user(args.email, password)
            action = "created" if created else "rotated password for"
            print(f"{action} smoke account {args.email.lower()} (id {user_id})")
            return 0
    except CliError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
