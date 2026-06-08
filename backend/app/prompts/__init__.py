"""Prompt template loading with safe variable substitution."""

from __future__ import annotations

from pathlib import Path

_PROMPTS_DIR = Path(__file__).resolve().parent


class PromptNotFoundError(FileNotFoundError):
    """Raised when a prompt template cannot be resolved."""


class _SafeFormatDict(dict):
    """Leave unknown {placeholders} intact during str.format_map."""

    def __missing__(self, key: str) -> str:
        return "{" + key + "}"


def _resolve_template_path(name: str) -> Path:
    normalized = name.strip().strip("/")
    if not normalized or ".." in normalized.split("/"):
        raise PromptNotFoundError(f"Invalid prompt name: {name!r}")

    base = _PROMPTS_DIR / normalized
    for ext in (".md", ".txt"):
        path = base.with_suffix(ext)
        if path.is_file():
            return path

    raise PromptNotFoundError(
        f"Prompt template not found: {name!r} "
        f"(looked for {base.with_suffix('.md')} and {base.with_suffix('.txt')})"
    )


def load_prompt(name: str, **vars) -> str:
    """Load a prompt template by name and apply safe {var} substitution."""
    path = _resolve_template_path(name)
    template = path.read_text(encoding="utf-8")
    if not vars:
        return template
    return template.format_map(_SafeFormatDict(**vars))