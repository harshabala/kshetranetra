import uuid
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.schemas.wargame import ImageRequest, Scene, SceneVisuals
from app.services.image_gen import (
    GENERATED_ROOT,
    MockImageProvider,
    create_image_adapter,
    expand_image_prompt,
    generate_scene_images,
    get_turn_image_status,
    image_output_path,
    validate_image_slot,
)
from tests.test_wargame import MOCK_SCENE_TURN_1


@pytest.fixture(autouse=True)
def isolated_generated_root(tmp_path, monkeypatch):
    generated = tmp_path / "generated"
    cache_file = generated / "_prompt_cache.json"
    monkeypatch.setattr("app.services.image_gen.GENERATED_ROOT", generated)
    monkeypatch.setattr("app.services.image_gen.CACHE_FILE", cache_file)
    generated.mkdir(parents=True, exist_ok=True)
    yield generated


def _scene_from_mock() -> Scene:
    return Scene.model_validate(MOCK_SCENE_TURN_1)


def test_mock_provider_generates_png_bytes():
    provider = MockImageProvider()
    png = provider.generate_image("test prompt", size="256x144")
    assert png[:8] == b"\x89PNG\r\n\x1a\n"
    assert len(png) > 32


def test_create_image_adapter_defaults_to_mock(monkeypatch):
    monkeypatch.setenv("IMAGE_PROVIDER", "mock")
    adapter = create_image_adapter()
    assert isinstance(adapter, MockImageProvider)


def test_validate_image_slot_rejects_traversal():
    with pytest.raises(ValueError):
        validate_image_slot("../etc/passwd")
    with pytest.raises(ValueError):
        validate_image_slot("hero/extra")


def test_expand_image_prompt_uses_template():
    scene = _scene_from_mock()
    request = scene.visuals.image_requests[0]
    prompt = expand_image_prompt(request, scene)
    assert request.prompt_hint in prompt
    assert scene.map.focus_region in prompt
    assert scene.sim_time in prompt


def test_generate_scene_images_writes_file_and_status(isolated_generated_root):
    session_id = uuid.uuid4()
    scene = _scene_from_mock()

    generate_scene_images(session_id, scene)

    output = image_output_path(session_id, scene.turn, "hero")
    assert output.is_file()
    status = get_turn_image_status(session_id, scene.turn)
    assert status["hero"] == "ready"


def test_prompt_cache_reuses_identical_prompt(isolated_generated_root):
    session_a = uuid.uuid4()
    session_b = uuid.uuid4()
    scene = _scene_from_mock()

    with patch("app.services.image_gen.create_image_adapter") as mock_factory:
        provider = MockImageProvider()
        mock_factory.return_value = provider
        with patch.object(provider, "generate_image", wraps=provider.generate_image) as generate:
            generate_scene_images(session_a, scene)
            generate_scene_images(session_b, scene)

    assert generate.call_count == 1
    assert image_output_path(session_a, scene.turn, "hero").is_file()
    assert image_output_path(session_b, scene.turn, "hero").is_file()
    assert (isolated_generated_root / "_prompt_cache.json").is_file()


def test_session_image_budget_limits_generation(isolated_generated_root, monkeypatch):
    monkeypatch.setattr("app.config.settings.image_max_per_session", 1)
    session_id = uuid.uuid4()
    scene = _scene_from_mock()
    scene = scene.model_copy(
        update={
            "visuals": scene.visuals.model_copy(
                update={
                    "image_requests": [
                        ImageRequest(
                            slot="hero",
                            type="satellite",
                            prompt_hint="first image",
                        ),
                        ImageRequest(
                            slot="inset",
                            type="newsroom",
                            prompt_hint="second image",
                        ),
                    ]
                }
            )
        }
    )

    generate_scene_images(session_id, scene)

    status = get_turn_image_status(session_id, scene.turn)
    statuses = set(status.values())
    assert "ready" in statuses
    assert "budget_exceeded" in statuses
    assert len(list((isolated_generated_root / str(session_id)).glob("*.png"))) == 1


def test_wargame_image_endpoints(client_db: TestClient, db, auth_user):
    from app.models.game_session import GameSession, GameTurn

    session_id = uuid.uuid4()
    scene = _scene_from_mock()
    session = GameSession(
        id=session_id,
        user_id=auth_user["user_id"],
        scenario_id=None,
        player_side="IND",
        status="active",
        current_turn=1,
    )
    db.add(session)
    db.add(
        GameTurn(
            session_id=session_id,
            turn_number=1,
            parent_turn_id=None,
            scene=scene.model_dump(mode="json"),
            player_decision=None,
            resolved_state={},
        )
    )
    db.commit()

    headers = auth_user["headers"]
    missing = client_db.get(
        f"/api/wargame/{session_id}/image/1/hero",
        headers=headers,
    )
    assert missing.status_code == 404

    generate_scene_images(session_id, scene)

    ready = client_db.get(
        f"/api/wargame/{session_id}/image/1/hero",
        headers=headers,
    )
    assert ready.status_code == 200
    assert ready.headers["content-type"].startswith("image/png")

    status_response = client_db.get(
        f"/api/wargame/{session_id}/images/status?turn=1",
        headers=headers,
    )
    assert status_response.status_code == 200
    payload = status_response.json()
    assert payload["image_status"]["hero"] == "ready"


def test_get_turn_image_status_reconciles_existing_files(isolated_generated_root):
    session_id = uuid.uuid4()
    session_dir = isolated_generated_root / str(session_id)
    session_dir.mkdir(parents=True)
    (session_dir / "1_hero.png").write_bytes(MockImageProvider().generate_image("hero"))

    status = get_turn_image_status(session_id, 1)
    assert status["hero"] == "ready"