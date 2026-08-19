"""Tests for S3/R2 object storage helpers."""

from pathlib import Path
from unittest.mock import MagicMock, patch

import pytest

from app.config import Settings
from app.services import object_storage
from app.services.object_storage import ObjectStorageUnavailable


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


def test_production_object_storage_validation_is_fail_fast():
    client = MagicMock()
    client.get_object.return_value = {
        "Body": MagicMock(read=lambda: b"kshetranetra-object-storage-readiness")
    }
    with patch(
        "app.services.object_storage.settings",
        Settings(
            environment="production",
            s3_bucket="kn-media",
            s3_access_key_id="access",
            s3_secret_access_key="secret",
        ),
    ):
        with patch("app.services.object_storage._s3_client", return_value=client):
            object_storage.validate_object_storage_configuration()
    client.head_bucket.assert_called_once_with(Bucket="kn-media")
    client.put_object.assert_called_once()
    client.get_object.assert_called_once()
    client.delete_object.assert_called_once()

    with patch(
        "app.services.object_storage.settings",
        Settings(
            environment="production",
            s3_bucket="kn-media",
            s3_access_key_id="access",
            s3_secret_access_key="secret",
        ),
    ):
        with patch(
            "app.services.object_storage._s3_client",
            side_effect=ImportError("boto3 missing"),
        ):
            with pytest.raises(ObjectStorageUnavailable, match="unavailable"):
                object_storage.validate_object_storage_configuration()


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
