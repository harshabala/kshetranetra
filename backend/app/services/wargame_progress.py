"""Turn-resolution progress phases for SSE / WebSocket streaming."""

from __future__ import annotations

import json
from typing import Any

# Minimal named phases streamed during POST /decide (Batch 15 MVP).
DECIDE_PHASE_LABELS: dict[str, str] = {
    "adjudicating": "Adjudicating theater reactions",
    "validating": "Validating game master response",
    "preparing": "Preparing next decision set",
}


def phase_payload(phase: str) -> dict[str, str]:
    return {
        "phase": phase,
        "label": DECIDE_PHASE_LABELS.get(phase, phase.replace("_", " ").title()),
    }


def sse_event(event: str, data: dict[str, Any]) -> str:
    """Format a single Server-Sent Events frame."""
    return f"event: {event}\ndata: {json.dumps(data, default=str)}\n\n"