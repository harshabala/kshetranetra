"""S3/R2-compatible object storage for generated wargame media."""

from __future__ import annotations

import logging
from pathlib import Path

from app.config import settings

logger = logging.getLogger(__name__)

GENERATED_ROOT = Path(__file__).resolve().parents[2] / "data" / "generated"
_OBJECT_PREFIX = "generated"


def is_object_storage_enabled() -> bool:
    return bool(settings.s3_bucket.strip())


def object_key_for_local_path(local_path: Path) -> str | None:
    """Map a generated media file to an object key under the generated/ prefix."""
    try:
        relative = local_path.resolve().relative_to(GENERATED_ROOT.resolve())
    except ValueError:
        return None
    return f"{_OBJECT_PREFIX}/{relative.as_posix()}"


def _s3_client():
    import boto3
    from botocore.config import Config

    kwargs: dict = {
        "service_name": "s3",
        "region_name": settings.s3_region or "auto",
        "aws_access_key_id": settings.s3_access_key_id or None,
        "aws_secret_access_key": settings.s3_secret_access_key or None,
        "config": Config(signature_version="s3v4"),
    }
    if settings.s3_endpoint_url:
        kwargs["endpoint_url"] = settings.s3_endpoint_url
    return boto3.client(**kwargs)


def upload_file(local_path: Path, *, content_type: str) -> bool:
    """Upload a local generated media file to object storage when configured."""
    if not is_object_storage_enabled() or not local_path.is_file():
        return False

    key = object_key_for_local_path(local_path)
    if not key:
        logger.warning("Skipping object upload for path outside generated root: %s", local_path)
        return False

    try:
        client = _s3_client()
        extra_args = {"ContentType": content_type}
        client.upload_file(
            str(local_path),
            settings.s3_bucket,
            key,
            ExtraArgs=extra_args,
        )
        logger.info("Uploaded generated media to s3://%s/%s", settings.s3_bucket, key)
        return True
    except Exception:
        logger.exception("Object storage upload failed for %s", local_path)
        return False


def download_file(key: str, dest: Path) -> bool:
    """Download an object to dest when object storage is configured."""
    if not is_object_storage_enabled():
        return False
    try:
        dest.parent.mkdir(parents=True, exist_ok=True)
        client = _s3_client()
        client.download_file(settings.s3_bucket, key, str(dest))
        return dest.is_file()
    except Exception:
        logger.exception("Object storage download failed for key=%s", key)
        return False


def object_exists(key: str) -> bool:
    if not is_object_storage_enabled():
        return False
    try:
        client = _s3_client()
        client.head_object(Bucket=settings.s3_bucket, Key=key)
        return True
    except Exception:
        return False


def ensure_local_media(local_path: Path) -> Path:
    """Return a readable local path, fetching from object storage when needed."""
    if local_path.is_file():
        return local_path

    key = object_key_for_local_path(local_path)
    if key and download_file(key, local_path):
        return local_path
    return local_path


def maybe_upload_generated_file(local_path: Path, *, content_type: str) -> None:
    """Best-effort upload after writing generated media to local disk."""
    if is_object_storage_enabled():
        upload_file(local_path, content_type=content_type)