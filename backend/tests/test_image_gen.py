import base64
import uuid
from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.schemas.wargame import ImageRequest, Scene, SceneVisuals
from app.services import object_storage
from app.services.image_gen import (
    GENERATED_ROOT,
    FluxImageProvider,
    ImagenImageProvider,
    MockImageProvider,
    ReplicateImageProvider,
    create_image_adapter,
    expand_image_prompt,
    generate_scene_images,
    get_turn_image_status,
    image_output_path,
    validate_image_slot,
)
from app.services.media_runtime_config import ResolvedImageConfig
from app.services.object_storage import (
    ObjectStorageUnavailable,
    _read_upload_state,
    _write_upload_state,
    upload_state_path,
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


def test_image_upload_pending_state_precedes_original_bytes(isolated_generated_root):
    session_id = uuid.uuid4()
    scene = _scene_from_mock()

    with patch.object(Path, "write_bytes", side_effect=SystemExit("simulated image crash")):
        with pytest.raises(SystemExit, match="simulated image crash"):
            generate_scene_images(session_id, scene)

    artifact = image_output_path(session_id, scene.turn, "hero")
    state = _read_upload_state(artifact)
    assert state["status"] == "pending"
    assert state["event_key"] == f"generated/{session_id}/{scene.turn}_hero.png"
    assert not artifact.exists()
    assert get_turn_image_status(session_id, scene.turn)["hero"] == "pending"


def test_incomplete_image_final_is_not_retried_or_marked_ready(
    isolated_generated_root, monkeypatch
):
    """A crash before promotion must not upload or expose partial final bytes."""
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", isolated_generated_root)
    session_id = uuid.uuid4()
    artifact = image_output_path(session_id, 1, "hero")
    artifact.parent.mkdir(parents=True)
    artifact.write_bytes(b"partial-png")
    artifact.with_name(f".{artifact.name}.interrupted.tmp").write_bytes(b"partial-temp")
    _write_upload_state(
        artifact,
        status="pending",
        attempts=0,
        content_type="image/png",
        metadata={"artifact_complete": False},
    )

    with (
        patch("app.services.object_storage.is_object_storage_enabled", return_value=True),
        patch("app.services.object_storage.upload_file") as upload,
        patch("app.services.image_gen.is_object_storage_enabled", return_value=True),
    ):
        assert object_storage.retry_pending_uploads() == 0
        assert get_turn_image_status(session_id, 1)["hero"] == "pending"

    upload.assert_not_called()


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

    # The persisted pending marker alone must keep an incomplete artifact out
    # of the public endpoint after a crash before its bytes were written.
    pending_artifact = image_output_path(session_id, scene.turn, "hero")
    _write_upload_state(
        pending_artifact,
        status="pending",
        attempts=0,
        content_type="image/png",
        metadata={"event_key": f"generated/{session_id}/{scene.turn}_hero.png"},
    )
    pending_without_file = client_db.get(
        f"/api/wargame/{session_id}/image/1/hero",
        headers=headers,
    )
    assert pending_without_file.status_code == 409
    upload_state_path(pending_artifact).unlink()

    # A crash between storage's failed marker and image-status persistence must
    # not expose the locally retained original bytes.
    seam_artifact = image_output_path(session_id, scene.turn, "hero")
    seam_artifact.parent.mkdir(parents=True, exist_ok=True)
    seam_artifact.write_bytes(MockImageProvider().generate_image("hero"))
    _write_upload_state(
        seam_artifact,
        status="failed",
        attempts=1,
        error="storage unavailable",
        content_type="image/png",
    )
    seam_response = client_db.get(
        f"/api/wargame/{session_id}/image/1/hero",
        headers=headers,
    )
    assert seam_response.status_code == 409
    seam_artifact.unlink()
    upload_state_path(seam_artifact).unlink()

    # When durable storage is configured, a local artifact with no confirmed
    # upload marker is also private. This covers a crash after bytes are
    # written but before the first upload attempt begins.
    untracked_artifact = image_output_path(session_id, scene.turn, "hero")
    untracked_artifact.write_bytes(MockImageProvider().generate_image("hero"))
    with patch("app.services.image_gen.is_object_storage_enabled", return_value=True):
        untracked_response = client_db.get(
            f"/api/wargame/{session_id}/image/1/hero",
            headers=headers,
        )
    assert untracked_response.status_code == 409
    untracked_artifact.unlink()

    # A failed durable upload leaves the original bytes available for retry,
    # but the public endpoint must not expose them before that retry succeeds.
    with patch(
        "app.services.image_gen.maybe_upload_generated_file",
        side_effect=ObjectStorageUnavailable("storage unavailable"),
    ):
        with pytest.raises(RuntimeError, match="Image generation failed"):
            generate_scene_images(session_id, scene)

    pending = client_db.get(
        f"/api/wargame/{session_id}/image/1/hero",
        headers=headers,
    )
    assert pending.status_code == 409

    with patch(
        "app.services.image_gen.maybe_upload_generated_file", return_value=True
    ):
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


def test_imagen_provider_decodes_base64():
    provider = MockImageProvider()
    png_bytes = provider.generate_image("test")
    b64 = base64.b64encode(png_bytes).decode()

    mock_response = MagicMock()
    mock_response.raise_for_status = MagicMock()
    mock_response.json.return_value = {"predictions": [{"bytesBase64Encoded": b64}]}

    with patch("app.services.image_gen.httpx.post", return_value=mock_response) as mock_post:
        with patch(
            "app.services.image_gen.get_resolved_image_config",
            return_value=ResolvedImageConfig(
                provider="imagen",
                api_key="google-key",
                max_per_session=3,
                base_url=None,
                source="env",
            ),
        ):
            result = ImagenImageProvider().generate_image("test prompt")

    assert result == png_bytes
    mock_post.assert_called_once()


def test_replicate_provider_polls_and_downloads():
    provider = MockImageProvider()
    png_bytes = provider.generate_image("test")
    image_url = "https://example.com/generated.png"

    create_response = MagicMock()
    create_response.raise_for_status = MagicMock()
    create_response.json.return_value = {
        "urls": {"get": "https://api.replicate.com/v1/predictions/abc"},
    }

    poll_response = MagicMock()
    poll_response.raise_for_status = MagicMock()
    poll_response.json.return_value = {"status": "succeeded", "output": [image_url]}

    download_response = MagicMock()
    download_response.raise_for_status = MagicMock()
    download_response.content = png_bytes

    with patch("app.services.image_gen.httpx.post", return_value=create_response):
        with patch("app.services.image_gen.httpx.get", side_effect=[poll_response, download_response]):
            with patch(
                "app.services.image_gen.get_resolved_image_config",
                return_value=ResolvedImageConfig(
                    provider="replicate",
                    api_key="replicate-token",
                    max_per_session=3,
                    base_url=None,
                    source="env",
                ),
            ):
                result = ReplicateImageProvider().generate_image("test prompt")

    assert result == png_bytes


def test_flux_provider_downloads_image_url():
    provider = MockImageProvider()
    png_bytes = provider.generate_image("test")
    image_url = "https://example.com/flux.png"

    create_response = MagicMock()
    create_response.raise_for_status = MagicMock()
    create_response.json.return_value = {"images": [{"url": image_url}]}

    download_response = MagicMock()
    download_response.raise_for_status = MagicMock()
    download_response.content = png_bytes

    with patch("app.services.image_gen.httpx.post", return_value=create_response):
        with patch("app.services.image_gen.httpx.get", return_value=download_response):
            with patch(
                "app.services.image_gen.get_resolved_image_config",
                return_value=ResolvedImageConfig(
                    provider="flux",
                    api_key="fal-key",
                    max_per_session=3,
                    base_url=None,
                    source="env",
                ),
            ):
                result = FluxImageProvider().generate_image("test prompt", size="512x288")

    assert result == png_bytes


def test_get_turn_image_status_reconciles_existing_files(isolated_generated_root):
    session_id = uuid.uuid4()
    session_dir = isolated_generated_root / str(session_id)
    session_dir.mkdir(parents=True)
    (session_dir / "1_hero.png").write_bytes(MockImageProvider().generate_image("hero"))

    status = get_turn_image_status(session_id, 1)
    assert status["hero"] == "ready"
