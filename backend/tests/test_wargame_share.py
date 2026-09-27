"""Read-only share links: revocation, cross-user isolation, readiness, turn cap."""

import json
from unittest.mock import patch

from app.models.game_session import GameSession
from tests.conftest import _register_test_user
from tests.test_wargame_ws import _seed_active_session


def test_share_link_is_read_only_revocable_and_owner_scoped(client_db, db, auth_user):
    session = _seed_active_session(db, auth_user["user_id"])
    intruder = _register_test_user(client_db)

    assert (
        client_db.post(f"/api/wargame/{session.id}/share", headers=intruder["headers"]).status_code
        == 403
    )
    shared = client_db.post(f"/api/wargame/{session.id}/share", headers=auth_user["headers"])
    assert shared.status_code == 200
    token = shared.json()["share_url"].rsplit("/", 1)[-1]
    assert len(token) >= 12

    client_db.cookies.clear()
    public = client_db.get(f"/api/shared/wargame/{token}")
    assert public.status_code == 200
    # No write verbs exist on the public path.
    assert client_db.post(f"/api/shared/wargame/{token}", json={}).status_code == 405

    assert (
        client_db.delete(f"/api/wargame/{session.id}/share", headers=intruder["headers"]).status_code
        == 403
    )
    assert (
        client_db.delete(f"/api/wargame/{session.id}/share", headers=auth_user["headers"]).status_code
        == 204
    )
    client_db.cookies.clear()
    assert client_db.get(f"/api/shared/wargame/{token}").status_code == 404


def test_shared_image_is_not_served_while_upload_pending(client_db, db, auth_user, tmp_path, monkeypatch):
    session = _seed_active_session(db, auth_user["user_id"])
    session.share_token = "tok-pending1"
    db.commit()
    monkeypatch.setattr("app.services.image_gen.GENERATED_ROOT", tmp_path)
    session_dir = tmp_path / str(session.id)
    session_dir.mkdir()
    (session_dir / "1_hero.png").write_bytes(b"partial")
    (session_dir / "1_hero.png.upload.json").write_text(json.dumps({"status": "pending"}))

    resp = client_db.get("/api/shared/wargame/tok-pending1/image/1/hero")

    assert resp.status_code == 409


def test_decide_refused_once_turn_ceiling_reached(client_db, db, auth_user, monkeypatch):
    session = _seed_active_session(db, auth_user["user_id"])
    monkeypatch.setattr("app.config.settings.max_turns_per_war", 1)

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        resp = client_db.post(
            f"/api/wargame/{session.id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resp.status_code == 400
    assert "turn limit" in resp.json()["detail"]
    MockAdapter.return_value.complete.assert_not_called()
    assert db.get(GameSession, session.id).current_turn == 1


def test_provider_error_details_are_not_returned_to_the_client(client_db, db, auth_user):
    session = _seed_active_session(db, auth_user["user_id"])
    raw = "upstream 500 at https://internal-llm.corp:8443/v1?key=sk-live-SECRET"

    with patch("app.services.wargame_llm_client.create_llm_adapter") as MockAdapter:
        MockAdapter.return_value.complete.side_effect = RuntimeError(raw)
        resp = client_db.post(
            f"/api/wargame/{session.id}/decide",
            json={"choice_id": "c1", "acting_turn": 1},
            headers=auth_user["headers"],
        )

    assert resp.status_code == 502
    assert "SECRET" not in resp.text
    assert "internal-llm" not in resp.text
    assert db.get(GameSession, session.id).current_turn == 1
