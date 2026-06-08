from app.prompts import load_prompt
from app.services.agent_llm_engine import (
    _extract_escalation_level,
    _resolve_expected_turn,
    _wargame_scene,
)


def test_resolve_expected_turn_handles_backtick_turn_label():
    text = "Emit one Scene JSON. `turn` must equal **4**."
    assert _resolve_expected_turn(text) == 4


def test_resolve_expected_turn_from_resolve_prompt():
    user_prompt = load_prompt(
        "game_master/resolve_turn",
        turn_number=1,
        next_turn_number=2,
        scenario_title="Errant missile",
        player_side="IND",
        sim_time="Day 1",
        escalation_level=3,
        player_decision="freetext: scramble air assets",
        chosen_choice_json="null",
        prior_scene_json='{"turn": 1}',
        turn_history_summary="Turn 1 opening",
        world_context="IND vs PAK",
    )
    assert _resolve_expected_turn(user_prompt) == 2


def test_resolve_expected_turn_from_opening_prompt():
    user_prompt = load_prompt(
        "game_master/opening",
        scenario_title="Errant missile",
        player_side="IND",
        player_side_name="India",
        scenario_config_json="{}",
        trigger_event="Missile incident",
        belligerents_summary="- IND: defender",
        primary_theaters="LoC",
        time_horizon_days=14,
        world_context="IND vs PAK",
    )
    assert _resolve_expected_turn(user_prompt) == 1


def test_extract_escalation_level_from_resolve_prompt():
    user_prompt = load_prompt(
        "game_master/resolve_turn",
        turn_number=1,
        next_turn_number=2,
        scenario_title="Errant missile",
        player_side="IND",
        sim_time="Day 1",
        escalation_level=4,
        player_decision="freetext: scramble air assets",
        chosen_choice_json="null",
        prior_scene_json='{"turn": 1, "escalation_level": 4}',
        turn_history_summary="Turn 1",
        world_context="IND vs PAK",
    )
    assert _extract_escalation_level(user_prompt) == 4


def test_wargame_scene_bumps_escalation_after_scramble_order():
    user_prompt = load_prompt(
        "game_master/resolve_turn",
        turn_number=1,
        next_turn_number=2,
        scenario_title="Errant missile",
        player_side="IND",
        sim_time="Day 1",
        escalation_level=4,
        player_decision="freetext: scramble air assets and retask satellites",
        chosen_choice_json="null",
        prior_scene_json='{"turn": 1, "escalation_level": 4}',
        turn_history_summary="Turn 1",
        world_context="IND vs PAK",
    )
    scene = _wargame_scene(user_prompt, "game master scene json")
    assert scene["turn"] == 2
    assert scene["escalation_level"] == 5


def test_wargame_scene_emits_correct_turn_for_resolve():
    user_prompt = load_prompt(
        "game_master/resolve_turn",
        turn_number=2,
        next_turn_number=3,
        scenario_title="Errant missile",
        player_side="IND",
        sim_time="Day 2",
        escalation_level=4,
        player_decision="freetext: scramble air assets and retask satellites",
        chosen_choice_json="null",
        prior_scene_json='{"turn": 2, "escalation_level": 4}',
        turn_history_summary="Turn 2",
        world_context="IND vs PAK",
    )
    scene = _wargame_scene(user_prompt, "game master system scene json")
    assert scene["turn"] == 3
    assert "ISR" in scene["situation"] or "air" in scene["situation"].lower()