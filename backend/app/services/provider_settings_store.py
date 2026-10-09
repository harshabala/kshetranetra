"""Postgres-backed store for admin-set provider settings, cached per worker.

Every worker keeps the last row it read for ``CACHE_TTL_SECONDS``. After that
it issues one ``SELECT version`` and only reloads the row when the version
moved, so an admin change reaches all workers within the TTL. Writes bump the
version and refresh the writer's cache immediately. If the database cannot
be read, the last cached value (or nothing, meaning "use env defaults") is
returned rather than failing the caller.
"""

from __future__ import annotations

import copy
import logging
import threading
import time
from dataclasses import dataclass
from typing import Iterable

from sqlalchemy import select

from app.database import SessionLocal
from app.models.provider_settings import ProviderSettings
from app.services import secret_box

logger = logging.getLogger(__name__)

CACHE_TTL_SECONDS = 30.0

SecretPath = tuple[str, ...]


@dataclass
class _Entry:
    version: int | None
    data: dict
    checked_at: float


_cache: dict[str, _Entry] = {}
_lock = threading.Lock()


def clear_cache() -> None:
    with _lock:
        _cache.clear()


def _split(data: dict, paths: Iterable[SecretPath]) -> tuple[dict, dict]:
    public = copy.deepcopy(data)
    secrets: dict[str, str] = {}
    for path in paths:
        node = public
        for key in path[:-1]:
            node = node.get(key) if isinstance(node, dict) else None
            if not isinstance(node, dict):
                break
        else:
            value = node.pop(path[-1], None)
            if value:
                secrets[".".join(path)] = str(value)
    return public, secrets


def _merge(public: dict, secrets: dict) -> dict:
    merged = copy.deepcopy(public)
    for dotted, value in secrets.items():
        keys = dotted.split(".")
        node = merged
        for key in keys[:-1]:
            node = node.setdefault(key, {})
        node[keys[-1]] = value
    return merged


def _row_to_data(row: ProviderSettings) -> dict:
    secrets: dict = {}
    if row.encrypted_secrets:
        try:
            secrets = secret_box.decrypt_json(row.encrypted_secrets)
        except secret_box.SecretBoxUnavailable as exc:
            logger.error("Provider settings kind=%s: %s; ignoring stored keys", row.kind, exc)
    return _merge(dict(row.payload or {}), secrets)


def load(kind: str) -> dict:
    """Return the stored settings for ``kind`` (secrets decrypted), or {}."""
    now = time.monotonic()
    with _lock:
        entry = _cache.get(kind)
        if entry is not None and now - entry.checked_at < CACHE_TTL_SECONDS:
            return copy.deepcopy(entry.data)

    db = SessionLocal()
    try:
        version = db.execute(
            select(ProviderSettings.version).where(ProviderSettings.kind == kind)
        ).scalar_one_or_none()
        if entry is not None and version == entry.version:
            data = entry.data
        elif version is None:
            data = {}
        else:
            row = db.get(ProviderSettings, kind)
            data = _row_to_data(row) if row is not None else {}
            version = row.version if row is not None else None
    except Exception:
        logger.warning("Provider settings read failed kind=%s; using cached/env values", kind, exc_info=True)
        with _lock:
            stale = _cache.get(kind)
        return copy.deepcopy(stale.data) if stale is not None else {}
    finally:
        db.close()

    with _lock:
        _cache[kind] = _Entry(version=version, data=copy.deepcopy(data), checked_at=now)
    return copy.deepcopy(data)


def save(kind: str, data: dict, secret_paths: Iterable[SecretPath]) -> None:
    """Persist ``data`` for ``kind``; secret fields are encrypted at rest.

    Raises SecretBoxUnavailable when secrets are present but no encryption
    key is configured (nothing is written in that case).
    """
    public, secrets = _split(data, secret_paths)
    encrypted = secret_box.encrypt_json(secrets) if secrets else None

    db = SessionLocal()
    try:
        row = db.execute(
            select(ProviderSettings).where(ProviderSettings.kind == kind).with_for_update()
        ).scalar_one_or_none()
        if row is None:
            row = ProviderSettings(kind=kind, version=1, payload=public, encrypted_secrets=encrypted)
            db.add(row)
        else:
            row.version = (row.version or 0) + 1
            row.payload = public
            row.encrypted_secrets = encrypted
        db.commit()
        version = row.version
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    with _lock:
        _cache[kind] = _Entry(
            version=version, data=_merge(public, secrets), checked_at=time.monotonic()
        )


def delete(kind: str) -> None:
    """Remove a stored kind (tests / reset to env defaults)."""
    db = SessionLocal()
    try:
        row = db.get(ProviderSettings, kind)
        if row is not None:
            db.delete(row)
            db.commit()
    except Exception:
        db.rollback()
        logger.warning("Provider settings delete failed kind=%s", kind, exc_info=True)
    finally:
        db.close()
    with _lock:
        _cache.pop(kind, None)
