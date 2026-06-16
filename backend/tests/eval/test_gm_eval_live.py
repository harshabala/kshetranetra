"""Optional live game-master eval against a cheap model (GM_EVAL_LIVE=true)."""

from __future__ import annotations

import os
import uuid

import pytest

from app.eval.gm_eval import evaluate_golden_scene
from tests.eval.conftest import (
    ERRANT_MISSILE_SCENARIO_CONFIG,
    ERRANT_MISSILE_WORLD_STATE,
)


@pytest.mark.gm_eval
def test_live_errant_missile_opening_turn(db):
    provider = os.environ.get("LLM_PROVIDER", "mock").strip().lower()
    if provider in {"mock", ""}:
        pytest.skip(
            "Set LLM_PROVIDER to a cheap live provider (e.g. ollama, gemini) "
            "for live game-master eval"
        )

    from app.models.game_session import GameSession
    from app.services.wargame_master import WargameMaster

    session = GameSession(
        user_id=uuid.uuid4(),
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=0,
    )
    db.add(session)
    db.flush()

    master = WargameMaster()
    scene = master.start_game(
        db,
        scenario_config=ERRANT_MISSILE_SCENARIO_CONFIG,
        world_state=ERRANT_MISSILE_WORLD_STATE,
        player_side="IND",
        session=session,
        scenario_context=ERRANT_MISSILE_SCENARIO_CONFIG["trigger_event"],
    )

    evaluate_golden_scene(
        scene.model_dump(mode="json"),
        expected_turn=1,
    )