"""Production-only configuration safety checks."""

from pathlib import Path

import pytest
from pydantic import ValidationError

from app.config import Settings


def production_settings(**overrides) -> Settings:
    values = {
        "environment": "production",
        "database_url": "postgresql://kn:database-password@db:5432/kshetranetra",
        "jwt_secret": "a-production-jwt-secret-that-is-not-a-placeholder",
        "cors_origins": "https://app.example.com",
        "redis_url": "redis://:redis-password@redis:6379/0",
        "llm_provider": "openai",
        "s3_bucket": "kn-media",
        "s3_access_key_id": "access-key",
        "s3_secret_access_key": "secret-key",
        "settings_encryption_key": "L0fz0n7xGxN2c0pZ7YzH1q3m4Yl1bqVvX0j8H9yq3Zk=",
    }
    values.update(overrides)
    return Settings(**values)


def test_production_requires_authenticated_redis():
    with pytest.raises(ValidationError, match="authenticated REDIS_URL"):
        production_settings(redis_url="redis://redis:6379/0")


def test_production_requires_redis_url():
    with pytest.raises(ValidationError, match="REDIS_URL"):
        production_settings(redis_url="")


def test_production_rejects_placeholder_jwt_secret():
    with pytest.raises(ValidationError, match="JWT_SECRET"):
        production_settings(jwt_secret="dev-only-change-this-in-real-environments")


def test_production_requires_explicit_https_cors_origin():
    with pytest.raises(ValidationError, match="CORS_ORIGINS"):
        production_settings(cors_origins="http://localhost:3000")


def test_production_metrics_require_a_scrape_token():
    with pytest.raises(ValidationError, match="METRICS_SCRAPE_TOKEN"):
        production_settings(metrics_enabled=True, metrics_scrape_token="")


def test_production_accepts_authenticated_redis_and_https_cors():
    settings = production_settings()

    assert settings.redis_url == "redis://:redis-password@redis:6379/0"


def test_production_ollama_requires_explicit_non_local_base_url():
    with pytest.raises(ValidationError, match="LLM_BASE_URL"):
        production_settings(llm_provider="ollama", llm_base_url="")

    with pytest.raises(ValidationError, match="reachable production Ollama"):
        production_settings(llm_provider="ollama", llm_base_url="http://localhost:11434")


def test_production_requires_durable_object_storage_credentials():
    with pytest.raises(ValidationError, match="S3_BUCKET"):
        production_settings(s3_bucket="")

    with pytest.raises(ValidationError, match="S3_ACCESS_KEY_ID"):
        production_settings(s3_access_key_id="")


def test_production_url_encodes_reserved_redis_password_characters():
    settings = production_settings(
        redis_url="",
        redis_password="hash#question?/percent%@colon:",
        redis_host="redis",
        redis_port=6379,
        redis_db=0,
    )

    assert (
        settings.redis_url
        == "redis://:hash%23question%3F%2Fpercent%25%40colon%3A@redis:6379/0"
    )


def test_production_compose_passes_redis_credentials_as_config_parts():
    compose = (Path(__file__).resolve().parents[2] / "docker-compose.prod.yml").read_text()

    assert "REDIS_URL: redis://" not in compose
    # backend, worker and migrate share the single x-backend-env anchor.
    assert compose.count("environment: *backend-env") == 3
    assert compose.count("REDIS_HOST: redis") == 1
    assert compose.count("REDIS_PORT: 6379") == 1
    assert compose.count("REDIS_DB: 0") == 1
    assert compose.count("REDIS_PASSWORD: ${REDIS_PASSWORD:?REDIS_PASSWORD required}") >= 2


def test_production_compose_requires_explicit_llm_configuration():
    compose = (Path(__file__).resolve().parents[2] / "docker-compose.prod.yml").read_text()

    assert compose.count("LLM_PROVIDER: ${LLM_PROVIDER:?LLM_PROVIDER required}") == 1
    assert compose.count("LLM_MODEL: ${LLM_MODEL:?LLM_MODEL required}") == 1
    assert compose.count("LLM_BASE_URL: ${LLM_BASE_URL:-}") == 1
    assert "LLM_PROVIDER: ${LLM_PROVIDER:-ollama}" not in compose


def test_production_compose_requires_durable_object_storage_for_backend_and_worker():
    compose = (Path(__file__).resolve().parents[2] / "docker-compose.prod.yml").read_text()

    for variable in (
        "S3_BUCKET: ${S3_BUCKET:?S3_BUCKET required}",
        "S3_ACCESS_KEY_ID: ${S3_ACCESS_KEY_ID:?S3_ACCESS_KEY_ID required}",
        "S3_SECRET_ACCESS_KEY: ${S3_SECRET_ACCESS_KEY:?S3_SECRET_ACCESS_KEY required}",
    ):
        assert compose.count(variable) == 1  # shared anchor used by backend and worker
    assert compose.count("environment: *backend-env") == 3


def test_production_refuses_dev_guest_mode():
    with pytest.raises(ValidationError, match="DEV_GUEST_MODE"):
        production_settings(dev_guest_mode=True)


def test_production_refuses_dev_guest_mode_env(monkeypatch):
    monkeypatch.setenv("DEV_GUEST_MODE", "true")
    with pytest.raises(ValidationError, match="DEV_GUEST_MODE"):
        production_settings()


def test_production_refuses_debug():
    with pytest.raises(ValidationError, match="DEBUG"):
        production_settings(debug=True)


def test_production_requires_long_jwt_secret():
    with pytest.raises(ValidationError, match="at least 32"):
        production_settings(jwt_secret="short-but-not-placeholder")


def test_production_rejects_unexpected_jwt_algorithm():
    with pytest.raises(ValidationError, match="JWT_ALGORITHM"):
        production_settings(jwt_algorithm="none")


def test_production_requires_settings_encryption_key():
    with pytest.raises(ValidationError, match="SETTINGS_ENCRYPTION_KEY"):
        production_settings(settings_encryption_key="")


def test_malformed_settings_encryption_key_is_rejected_everywhere():
    with pytest.raises(ValidationError, match="Fernet"):
        Settings(database_url="sqlite://", settings_encryption_key="not-a-key")


def test_invalid_configuration_exits_with_a_readable_message():
    import os
    import subprocess
    import sys

    backend = Path(__file__).resolve().parents[1]
    env = {
        "PATH": os.environ.get("PATH", ""),
        "TESTING": "true",
        "ENVIRONMENT": "production",
        "DATABASE_URL": "postgresql://kn:pw@db:5432/kn",
        "JWT_SECRET": "short",
    }
    result = subprocess.run(
        [sys.executable, "-c", "import app.config"],
        cwd=backend,
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert result.returncode == 1
    assert "FATAL: KshetraNetra configuration is invalid" in result.stderr
    assert "JWT_SECRET" in result.stderr
    assert "Traceback" not in result.stderr


def test_production_rejects_short_previous_jwt_secret():
    with pytest.raises(ValidationError, match="JWT_SECRET_PREVIOUS"):
        production_settings(jwt_secret_previous="too-short")


def test_production_rejects_previous_secret_equal_to_current():
    current = "a-production-jwt-secret-that-is-not-a-placeholder"
    with pytest.raises(ValidationError, match="JWT_SECRET_PREVIOUS"):
        production_settings(jwt_secret_previous=current)


def test_production_accepts_valid_previous_jwt_secret():
    settings = production_settings(jwt_secret_previous="x" * 40)
    assert settings.jwt_secret_previous == "x" * 40
