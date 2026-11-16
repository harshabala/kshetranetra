"""Two scripted playthroughs of one scenario with different decisions give reports that differ
and cite the differing decisions. Fake model only."""

import json
from pathlib import Path
from unittest.mock import patch

import pytest

from app.models.game_session import GameTurn
from app.schemas.wargame import GameStateSnapshot
from app.services.causal_record import build_report_from_record
from tests.test_grounding_retry import ScriptedModel
from tests.test_wargame import _create_ready_scenario

R = {r["id"]: r for r in json.loads(
    (Path(__file__).parent / "fixtures/grounding/errant_missile_turns.json").read_text())["records"]}


@pytest.fixture
def model():
    fake = ScriptedModel([])
    with patch("app.services.wargame_llm_client.create_llm_adapter", return_value=fake):
        yield fake


def _play(client_db, db, auth_user, model, script, choices):
    """Start, then decide with each choice id in turn; return session id."""
    scenario = _create_ready_scenario(db, auth_user["user_id"])
    model.script = [script[0]]
    sid = client_db.post(
        "/api/wargame/start",
        json={"scenario_id": str(scenario.id), "player_side": "IND"},
        headers=auth_user["headers"],
    ).json()["session_id"]
    for acting, (choice, scene) in enumerate(zip(choices, script[1:]), start=1):
        model.script = [scene]
        resp = client_db.post(
            f"/api/wargame/{sid}/decide",
            json={"choice_id": choice, "acting_turn": acting},
            headers=auth_user["headers"],
        )
        assert resp.status_code == 200, resp.text
        assert resp.json().get("llm_degradation") is None  # grounded, not a fallback
    return sid


def _report(client_db, auth_user, sid):
    resp = client_db.get(f"/api/wargame/{sid}/report", headers=auth_user["headers"])
    assert resp.status_code == 200, resp.text
    return resp.json()


def test_different_decisions_produce_different_cited_reports(client_db, db, auth_user, model):
    opening = R["clean-B01"]["scene"]
    calm = [opening, R["clean-A02"]["scene"], R["clean-A03"]["scene"]]
    hard = [opening, R["clean-B02"]["scene"], R["clean-B03"]["scene"]]
    sid_a = _play(client_db, db, auth_user, model, calm, ["c1", "c1"])   # hotline, hotline
    sid_b = _play(client_db, db, auth_user, model, hard, ["c3", "c2"])   # strike corps, air defence
    a, b = _report(client_db, auth_user, sid_a), _report(client_db, auth_user, sid_b)

    assert a != b
    assert [c["decision"] for c in a["chain"]] == ["Activate the hotline"] * 2
    assert [c["decision"] for c in b["chain"]] == [
        "Pre-position strike corps", "Raise air-defense readiness"]
    # the differing outcomes are attributed to the differing decisions
    assert "Escalation rose from 4 to 5." in b["chain"][0]["effects"]
    assert any("losses: 1 jf-17" in e for e in b["chain"][1]["effects"])
    assert not any("losses" in e for c in a["chain"] for e in c["effects"])
    assert b["turning_points"] and a["turning_points"] != b["turning_points"]
    assert "Pre-position strike corps" in json.dumps(b["turning_points"])
    assert "Pre-position strike corps" not in json.dumps(a)


def test_report_is_built_from_the_persisted_record_not_the_scenes(client_db, db, auth_user, model):
    sid = _play(client_db, db, auth_user, model,
                [R["clean-B01"]["scene"], R["clean-B02"]["scene"]], ["c3"])
    db.expire_all()
    latest = db.query(GameTurn).filter_by(session_id=sid).order_by(GameTurn.turn_number.desc()).first()
    state = GameStateSnapshot.model_validate(latest.resolved_state)
    assert len(state.causal_record) == 1 and state.causal_record[0].decision.choice_id == "c3"
    # editing the record changes the report, so the report is not a fresh summary of the scenes
    state.causal_record[0].decision.text = "Edited order"
    report = build_report_from_record(state, outcome="stalemate", turn_count=2)
    assert report["chain"][0]["decision"] == "Edited order"
