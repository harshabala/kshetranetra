"""Tests for S3/R2 object storage helpers."""

import json
from hashlib import sha256

from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4
from unittest.mock import MagicMock, patch
import sys

import pytest

from app.config import Settings
from app.services import object_storage
from app.services.object_storage import ObjectStorageUnavailable
from app.services import image_gen
from app.schemas.wargame import Scene
from tests.test_wargame import MOCK_SCENE_TURN_1


def _production_settings(**overrides) -> Settings:
    values = {
        "environment": "production",
        "jwt_secret": "test-secret-that-is-not-a-placeholder",
        "redis_url": "redis://:secret@redis:6379/0",
        "llm_provider": "mock",
        "cors_origins": "https://app.example.test",
        "s3_bucket": "kn-media",
        "s3_access_key_id": "access",
        "s3_secret_access_key": "secret",
    }
    values.update(overrides)
    return Settings(**values)


def test_object_storage_disabled_by_default():
    with patch("app.services.object_storage.settings", Settings(s3_bucket="")):
        assert object_storage.is_object_storage_enabled() is False


def test_object_key_for_local_path():
    root = object_storage.GENERATED_ROOT
    local = root / "session-1" / "1_hero.png"
    assert object_storage.object_key_for_local_path(local) == "generated/session-1/1_hero.png"


def test_object_key_for_telemetry_path(tmp_path, monkeypatch):
    telemetry_root = tmp_path / "telemetry"
    monkeypatch.setattr(object_storage, "TELEMETRY_ROOT", telemetry_root)
    local = telemetry_root / "wargame_sessions.jsonl"

    assert object_storage.object_key_for_local_path(local) == "telemetry/wargame_sessions.jsonl"


def test_retry_pending_uploads_includes_telemetry(tmp_path, monkeypatch):
    generated_root = tmp_path / "generated"
    telemetry_root = tmp_path / "telemetry"
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", generated_root)
    monkeypatch.setattr(object_storage, "TELEMETRY_ROOT", telemetry_root)
    local = telemetry_root / "wargame_sessions.jsonl"
    local.parent.mkdir(parents=True)
    local.write_text('{"session_id":"one"}\n', encoding="utf-8")
    object_storage._write_upload_state(local, status="failed", attempts=1, error="offline")
    mock_client = MagicMock()

    with patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")):
        with patch("app.services.object_storage._s3_client", return_value=mock_client):
            assert object_storage.retry_pending_uploads() == 1

    mock_client.upload_file.assert_called_once()


def test_retry_pending_uploads_reconstructs_pending_telemetry_payload(tmp_path, monkeypatch):
    generated_root = tmp_path / "generated"
    telemetry_root = tmp_path / "telemetry"
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", generated_root)
    monkeypatch.setattr(object_storage, "TELEMETRY_ROOT", telemetry_root)
    local = telemetry_root / "events" / "recent" / "pending.json"
    payload = '{"event_id":"pending","session_id":"one"}'
    state_path = object_storage.upload_state_path(local)
    state_path.parent.mkdir(parents=True)
    state_path.write_text(
        json.dumps(
            {
                "status": "pending",
                "attempts": 0,
                "content_type": "application/json",
                "payload": payload,
            }
        ),
        encoding="utf-8",
    )
    mock_client = MagicMock()

    with patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")):
        with patch("app.services.object_storage._s3_client", return_value=mock_client):
            assert object_storage.retry_pending_uploads() == 1

    assert local.read_text(encoding="utf-8") == payload
    mock_client.upload_file.assert_called_once()


def test_upload_state_uses_atomic_replace(tmp_path, monkeypatch):
    local = tmp_path / "generated" / "1_hero.png"
    replacements: list[tuple[Path, Path]] = []
    original_replace = Path.replace

    def track_replace(source: Path, target: Path) -> Path:
        replacements.append((source, target))
        return original_replace(source, target)

    monkeypatch.setattr(Path, "replace", track_replace)
    object_storage._write_upload_state(local, status="pending", attempts=0)

    assert replacements
    assert replacements[0][1] == object_storage.upload_state_path(local)
    assert object_storage._read_upload_state(local)["status"] == "pending"


def test_maybe_upload_skips_when_unconfigured(tmp_path, monkeypatch):
    local = tmp_path / "1_hero.png"
    local.write_bytes(b"png")
    with patch("app.services.object_storage.settings", Settings(s3_bucket="")):
        object_storage.maybe_upload_generated_file(local, content_type="image/png")
    # No exception and no upload attempted


def test_upload_file_when_configured(tmp_path, monkeypatch):
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", tmp_path / "generated")
    local = object_storage.GENERATED_ROOT / "test-session" / "1_hero.png"
    local.parent.mkdir(parents=True, exist_ok=True)
    local.write_bytes(b"png-data")

    mock_client = MagicMock()
    with patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")):
        with patch("app.services.object_storage._s3_client", return_value=mock_client):
            assert object_storage.upload_file(local, content_type="image/png") is True
    mock_client.upload_file.assert_called_once()


def test_failed_upload_persists_retryable_state(tmp_path, monkeypatch):
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", tmp_path / "generated")
    local = object_storage.GENERATED_ROOT / "retry-session" / "1_hero.png"
    local.parent.mkdir(parents=True, exist_ok=True)
    local.write_bytes(b"png-data")
    mock_client = MagicMock()
    mock_client.upload_file.side_effect = OSError("object store unavailable")

    with patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")):
        with patch("app.services.object_storage._s3_client", return_value=mock_client):
            with pytest.raises(ObjectStorageUnavailable, match="Durable object upload failed"):
                object_storage.maybe_upload_generated_file(local, content_type="image/png")

    state = object_storage.upload_state_path(local)
    assert state.is_file()
    assert state.read_text(encoding="utf-8").find('"status":"failed"') >= 0


def test_durable_image_upload_retry_preserves_generated_payload(tmp_path, monkeypatch):
    generated = tmp_path / "generated"
    monkeypatch.setattr(image_gen, "GENERATED_ROOT", generated)
    monkeypatch.setattr(image_gen, "CACHE_FILE", generated / "_prompt_cache.json")
    session_id = uuid4()
    scene = Scene.model_validate(MOCK_SCENE_TURN_1)
    generated_payload = b"original generated image"
    outcome = image_gen._GenerationOutcome(
        png_bytes=generated_payload,
        source="generated",
    )

    with (
        patch(
            "app.services.image_gen._generate_with_policy_fallback",
            return_value=outcome,
        ),
        patch(
            "app.services.image_gen.maybe_upload_generated_file",
            side_effect=ObjectStorageUnavailable("storage unavailable"),
        ),
    ):
        with pytest.raises(RuntimeError, match="Image generation failed"):
            image_gen.generate_scene_images(session_id, scene)

    dest = image_gen.image_output_path(session_id, scene.turn, "hero")
    assert dest.read_bytes() == generated_payload

    with patch(
        "app.services.image_gen.maybe_upload_generated_file",
        return_value=True,
    ) as upload:
        image_gen.generate_scene_images(session_id, scene)

    assert dest.read_bytes() == generated_payload
    assert image_gen.get_turn_image_status(session_id, scene.turn)["hero"] == "ready"
    upload.assert_called_once_with(dest, content_type="image/png")


def test_production_object_storage_validation_is_fail_fast():
    client = MagicMock()
    client.get_object.return_value = {
        "Body": MagicMock(read=lambda: b"kshetranetra-object-storage-readiness")
    }
    with patch(
        "app.services.object_storage.settings",
        _production_settings(),
    ):
        with patch("app.services.object_storage._s3_client", return_value=client):
            object_storage.validate_object_storage_configuration()
    client.head_bucket.assert_called_once_with(Bucket="kn-media")
    client.put_object.assert_called_once()
    client.get_object.assert_called_once()
    client.delete_object.assert_called_once()

    with patch(
        "app.services.object_storage.settings",
        _production_settings(),
    ):
        with patch(
            "app.services.object_storage._s3_client",
            side_effect=ImportError("boto3 missing"),
        ):
            with pytest.raises(ObjectStorageUnavailable, match="unavailable"):
                object_storage.validate_object_storage_configuration()


def test_s3_client_has_bounded_connect_read_and_retry_limits():
    create_client = MagicMock()

    class FakeConfig:
        def __init__(self, **kwargs):
            self.connect_timeout = kwargs["connect_timeout"]
            self.read_timeout = kwargs["read_timeout"]
            self.retries = kwargs["retries"]

    with (
        patch("app.services.object_storage.settings", _production_settings(
            s3_connect_timeout_seconds=1.5,
            s3_read_timeout_seconds=2.5,
            s3_max_attempts=2,
        )),
        patch.dict(
            sys.modules,
            {
                "boto3": SimpleNamespace(client=create_client),
                "botocore.config": SimpleNamespace(Config=FakeConfig),
            },
        ),
    ):
        object_storage._s3_client()

    config = create_client.call_args.kwargs["config"]
    assert config.connect_timeout == 1.5
    assert config.read_timeout == 2.5
    assert config.retries["total_max_attempts"] == 2


def test_production_storage_timeouts_must_be_positive_and_bounded():
    with pytest.raises(ValueError, match="s3_connect_timeout_seconds"):
        _production_settings(s3_connect_timeout_seconds=0)
    with pytest.raises(ValueError, match="s3_max_attempts"):
        _production_settings(s3_max_attempts=4)


def test_retry_pending_uploads_retries_failed_artifacts(tmp_path, monkeypatch):
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", tmp_path / "generated")
    local = object_storage.GENERATED_ROOT / "retry-session-2" / "1_hero.png"
    local.parent.mkdir(parents=True, exist_ok=True)
    local.write_bytes(b"png-data")
    object_storage._write_upload_state(local, status="failed", attempts=1, error="offline")
    mock_client = MagicMock()

    with patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")):
        with patch("app.services.object_storage._s3_client", return_value=mock_client):
            assert object_storage.retry_pending_uploads() == 1

    assert '"status":"uploaded"' in object_storage.upload_state_path(local).read_text()


def test_retry_pending_uploads_retries_pending_artifacts(tmp_path, monkeypatch):
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", tmp_path / "generated")
    local = object_storage.GENERATED_ROOT / "pending-session" / "1_hero.png"
    local.parent.mkdir(parents=True, exist_ok=True)
    local.write_bytes(b"png-data")
    object_storage._write_upload_state(local, status="pending", attempts=0)
    mock_client = MagicMock()

    with patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")):
        with patch("app.services.object_storage._s3_client", return_value=mock_client):
            assert object_storage.retry_pending_uploads() == 1

    assert '"status":"uploaded"' in object_storage.upload_state_path(local).read_text()


def test_ensure_local_media_fetches_from_object_storage(tmp_path, monkeypatch):
    root = tmp_path / "generated"
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", root)
    local = root / "missing-session" / "2_inset.png"
    if local.exists():
        local.unlink()
    local.parent.mkdir(parents=True, exist_ok=True)

    def fake_download(key: str, dest: Path) -> bool:
        dest.write_bytes(b"fetched")
        return True

    with patch("app.services.object_storage.is_object_storage_enabled", return_value=True):
        with patch("app.services.object_storage.download_file", side_effect=fake_download):
            result = object_storage.ensure_local_media(local)
    assert result.is_file()
    assert result.read_bytes() == b"fetched"
    local.unlink(missing_ok=True)


@pytest.mark.parametrize("suffix", [".png", ".mp4"])
def test_download_rejects_partial_media_and_cleans_every_local_copy(
    tmp_path, monkeypatch, suffix
):
    """Verified image and video downloads never expose a partial final file."""
    generated = tmp_path / "generated"
    monkeypatch.setattr(object_storage, "GENERATED_ROOT", generated)
    dest = generated / "session" / f"artifact{suffix}"
    dest.parent.mkdir(parents=True)
    dest.write_bytes(b"old-partial")
    expected = b"durable-media"
    object_storage._write_upload_state(
        dest,
        status="uploaded",
        attempts=1,
        content_type="image/png" if suffix == ".png" else "video/mp4",
        metadata={
            "artifact_complete": True,
            "artifact_size": len(expected),
            "artifact_sha256": sha256(expected).hexdigest(),
        },
    )

    client = MagicMock()

    def write_partial(_bucket: str, _key: str, target: str):
        Path(target).write_bytes(b"partial-download")

    client.download_file.side_effect = write_partial
    with (
        patch("app.services.object_storage.settings", Settings(s3_bucket="kn-media")),
        patch("app.services.object_storage._s3_client", return_value=client),
    ):
        assert object_storage.download_file("generated/session/artifact", dest) is False
        result = object_storage.ensure_local_media(dest)

    assert result == dest
    assert not result.exists()
    assert not list(dest.parent.glob(f".{dest.name}.*.download"))
