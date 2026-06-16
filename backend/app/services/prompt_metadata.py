"""Prompt hashing for turn replay / audit metadata."""

from __future__ import annotations

import hashlib


def compute_prompt_hash(system_prompt: str, user_prompt: str) -> str:
    """Stable SHA-256 digest (truncated) for system + user prompt pair."""
    payload = f"{system_prompt}\n---\n{user_prompt}".encode("utf-8")
    return hashlib.sha256(payload).hexdigest()[:32]