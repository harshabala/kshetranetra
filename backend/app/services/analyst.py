"""Post-turn learning cell. It reads persisted facts; it never calls an LLM."""
from __future__ import annotations

from app.schemas.wargame import Citation
from pydantic import BaseModel, Field


class AnalystDebrief(BaseModel):
    summary: str
    citations: list[Citation] = Field(default_factory=list)


def build_analyst_debrief(*, persisted_turns: list[dict]) -> AnalystDebrief:
    summaries, citations = [], []
    seen = set()
    for turn in persisted_turns:
        scene = turn.get("scene", {})
        summaries.append(f"Turn {turn.get('turn_number', scene.get('turn', '?'))}: {scene.get('situation', 'No recorded situation.')[:280]}")
        for citation in (scene.get("trigger") or {}).get("citations", []):
            parsed = Citation.model_validate(citation)
            if parsed.key not in seen:
                citations.append(parsed)
                seen.add(parsed.key)
    return AnalystDebrief(summary="\n".join(summaries) or "No persisted turns are available.", citations=citations)
