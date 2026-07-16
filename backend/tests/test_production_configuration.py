"""Production-only configuration safety checks."""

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
