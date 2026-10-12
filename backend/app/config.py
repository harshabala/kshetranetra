import os
import sys
from urllib.parse import quote, urlparse
from pydantic import ConfigDict, Field, ValidationError, field_validator, model_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Pytest sets TESTING before application modules are imported in tests/conftest.py.
    # Do not parse an ignored developer dotenv file during test collection: it can
    # contain obsolete keys unrelated to the backend Settings contract.
    model_config = ConfigDict(
        env_file=None if os.getenv("TESTING", "").lower() == "true" else ".env"
    )

    database_url: str | None = None

    @field_validator("database_url", mode="before")
    @classmethod
    def validate_database_url(cls, v):
        if v:
            return v
        user = os.getenv("DB_USER", "")
        password = os.getenv("DB_PASSWORD", "")
        host = os.getenv("DB_HOST", "localhost")
        port = os.getenv("DB_PORT", "5432")
        name = os.getenv("DB_NAME", "kshetranetra")
        if not user or not password:
            raise ValueError(
                "Database credentials required. Set DB_USER, DB_PASSWORD environment variables, "
                "or provide DATABASE_URL directly."
            )
        return f"postgresql://{user}:{password}@{host}:{port}/{name}"

    llm_provider: str = "ollama"
    llm_model: str = "llama3.1"
    llm_api_key: str = ""
    llm_base_url: str | None = None

    @field_validator("llm_base_url", mode="after")
    @classmethod
    def validate_llm_base_url(cls, v: str | None) -> str | None:
        if v and str(v).strip():
            from app.services.url_safety import validate_outbound_url

            return validate_outbound_url(str(v).strip())
        return v

    # Image generation (wargame scene visuals)
    image_provider: str = "mock"
    image_api_key: str = ""
    image_max_per_session: int = 3

    # Video recap (cinematic reel on game completion — opt-in)
    video_provider: str = "mock"
    video_api_key: str = ""
    video_max_clips: int = 8
    video_max_per_user_per_day: int = 3

    # Per-user daily usage caps (abuse / cost protection)
    daily_llm_turns_per_user: int = 200
    daily_image_gens_per_user: int = 20
    # Video recap cap reuses video_max_per_user_per_day (DAILY_VIDEO_GENS_PER_USER alias)
    daily_estimated_usd_cap: float | None = None
    # Service-wide daily circuit breakers across *all* users (0 disables). They
    # bound spend even if someone farms accounts to multiply per-user caps.
    # Defaults sized for a single-operator private beta; raise them via env.
    global_daily_llm_calls_cap: int = Field(default=400, ge=0)
    global_daily_image_gens_cap: int = Field(default=60, ge=0)
    global_daily_video_gens_cap: int = Field(default=5, ge=0)
    # Burst limit for LLM-backed HTTP/WebSocket actions, per user (or per IP
    # when unauthenticated), per minute.
    rate_limit_llm_per_minute: int = Field(default=12, ge=1)
    # Upper bound on War Room simulation steps per run (each step is one LLM
    # call); the parsed scenario's time horizon is clamped to this.
    max_simulation_steps: int = Field(default=40, ge=5, le=365)
    # Hard ceiling on resolved turns per war (the outcome engine normally ends
    # a war at turn 20; this is the backstop against runaway sessions).
    max_turns_per_war: int = Field(default=30, ge=2, le=200)

    # Fernet key used to encrypt provider API keys stored in the database.
    settings_encryption_key: str = ""

    @field_validator("settings_encryption_key", mode="after")
    @classmethod
    def validate_settings_encryption_key(cls, v: str) -> str:
        v = (v or "").strip()
        if v:
            from app.services.secret_box import validate_key

            validate_key(v)
        return v

    # Security (read directly in auth_service for early failure; declared here for validation/docs)
    jwt_secret: str | None = None
    # Comma-separated retired secrets accepted for verification only during a
    # rotation window (see docs/SECRET_ROTATION.md).
    jwt_secret_previous: str = ""
    jwt_algorithm: str = "HS256"
    jwt_expiration_hours: int = 24
    enable_external_enrichment: bool = False
    enable_country_metrics_refresh: bool = False
    enable_news_context: bool = False
    enable_conflict_context: bool = False
    world_bank_refresh_max_age_hours: int = 24
    news_context_max_items: int = 5
    news_context_lookback_days: int = 7
    conflict_context_source: str = "gdelt"
    acled_base_url: str | None = None
    gdelt_base_url: str | None = None
    enable_sipri_refresh: bool = False
    enable_iiss_refresh: bool = False
    enable_opensky_refresh: bool = False
    enable_ais_refresh: bool = False
    enable_firms_refresh: bool = False
    enable_weather_refresh: bool = False
    enable_reliefweb_refresh: bool = False
    firms_api_key: str | None = None
    enrichment_refresh_interval_hours: int = 24
    enable_intelligence_refresh: bool = False
    intelligence_refresh_interval_hours: int = 24 * 30
    intelligence_refresh_dyads: str = "IND-CHN"

    # Production / ops
    environment: str = "development"
    media_storage_required: bool = False
    deploy_smoke_enabled: bool = False
    persist_keys_to_disk: bool = True
    dev_guest_mode: bool | None = None
    debug: bool = False
    expose_api_docs: bool = False
    max_request_body_bytes: int = Field(default=1024 * 1024, ge=16 * 1024)
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:3000,http://localhost:3001"
    rate_limit_auth_per_minute: int = 20
    rate_limit_api_per_minute: int = 300
    sentry_dsn: str = ""
    app_version: str = "0.1.0"
    metrics_enabled: bool = False
    metrics_scrape_token: str = ""
    redis_url: str = ""
    redis_password: str = ""
    redis_host: str = "localhost"
    redis_port: int = 6379
    redis_db: int = 0

    # PostgreSQL pool / timeout tuning (ignored for SQLite)
    db_pool_size: int | None = None
    db_max_overflow: int | None = None
    db_pool_pre_ping: bool = False
    db_statement_timeout_ms: int | None = None

    # Object storage for generated wargame media (S3-compatible, e.g. AWS S3 or Cloudflare R2)
    s3_bucket: str = ""
    s3_endpoint_url: str | None = None
    s3_access_key_id: str = ""
    s3_secret_access_key: str = ""
    s3_region: str = "auto"
    s3_public_base_url: str | None = None
    s3_connect_timeout_seconds: float = Field(default=2.0, gt=0, le=10)
    s3_read_timeout_seconds: float = Field(default=5.0, gt=0, le=30)
    s3_max_attempts: int = Field(default=2, ge=1, le=3)

    @field_validator("s3_endpoint_url", "s3_public_base_url", mode="after")
    @classmethod
    def validate_s3_urls(cls, v: str | None) -> str | None:
        if v and str(v).strip():
            from app.services.url_safety import validate_outbound_url

            return validate_outbound_url(str(v).strip())
        return v

    @model_validator(mode="after")
    def apply_persist_keys_policy(self) -> "Settings":
        """Disable disk key persistence in production unless explicitly overridden."""
        env_flag = os.getenv("PERSIST_KEYS_TO_DISK")
        if env_flag is not None:
            self.persist_keys_to_disk = env_flag.strip().lower() in {"true", "1", "yes"}
        elif self.environment == "production":
            self.persist_keys_to_disk = False
        return self

    @model_validator(mode="after")
    def build_redis_url_from_parts(self) -> "Settings":
        """Build a safe Redis URL when deployment passes credentials separately."""
        if not self.redis_url and self.redis_password:
            encoded_password = quote(self.redis_password, safe="")
            self.redis_url = (
                f"redis://:{encoded_password}@{self.redis_host}:"
                f"{self.redis_port}/{self.redis_db}"
            )
        return self

    @model_validator(mode="after")
    def validate_production_configuration(self) -> "Settings":
        """Fail closed when a production process is missing critical controls."""
        if self.environment.lower() != "production" and not self.media_storage_required:
            return self

        guest_env = os.getenv("DEV_GUEST_MODE", "").strip().lower()
        if self.dev_guest_mode or guest_env in {"true", "1", "yes"}:
            raise ValueError("DEV_GUEST_MODE must not be enabled in production")

        if self.debug:
            raise ValueError("DEBUG must be false in production")

        if not self.jwt_secret or self.jwt_secret in {
            "dev-only-change-this-in-real-environments",
            "your-secure-jwt-secret-here",
        }:
            raise ValueError("JWT_SECRET must be a non-placeholder secret in production")
        if len(self.jwt_secret) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters in production")
        previous = [p.strip() for p in self.jwt_secret_previous.split(",") if p.strip()]
        if any(len(p) < 32 for p in previous):
            raise ValueError("JWT_SECRET_PREVIOUS entries must be at least 32 characters")
        if self.jwt_secret in previous:
            raise ValueError("JWT_SECRET_PREVIOUS must not repeat the current JWT_SECRET")
        if self.jwt_algorithm not in {"HS256", "HS384", "HS512"}:
            raise ValueError("JWT_ALGORITHM must be one of HS256, HS384, HS512 in production")

        if not self.settings_encryption_key:
            raise ValueError(
                "SETTINGS_ENCRYPTION_KEY is required in production (Fernet key for "
                "provider API keys stored in the database)"
            )

        if not self.redis_url:
            raise ValueError(
                "REDIS_URL (or REDIS_PASSWORD + REDIS_HOST) is required in production"
            )

        redis = urlparse(self.redis_url)
        if redis.scheme not in {"redis", "rediss"} or not redis.hostname or not redis.password:
            raise ValueError(
                "production requires an authenticated REDIS_URL using redis:// or rediss://"
            )

        if self.llm_provider.strip().lower() == "ollama":
            if not self.llm_base_url or not self.llm_base_url.strip():
                raise ValueError(
                    "LLM_BASE_URL is required in production when LLM_PROVIDER=ollama"
                )
            llm_host = urlparse(self.llm_base_url).hostname
            if llm_host and llm_host.lower() in {"localhost", "127.0.0.1", "::1"}:
                raise ValueError(
                    "LLM_BASE_URL must point to a reachable production Ollama service"
                )

        if not self.s3_bucket.strip():
            raise ValueError(
                "S3_BUCKET is required in production for durable media and telemetry storage"
            )
        if not self.s3_access_key_id.strip() or not self.s3_secret_access_key.strip():
            raise ValueError(
                "S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY are required in production"
            )

        origins = [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
        if not origins or any(
            urlparse(origin).scheme != "https" or not urlparse(origin).hostname
            for origin in origins
        ):
            raise ValueError("CORS_ORIGINS must contain explicit HTTPS origins in production")

        if self.metrics_enabled and not self.metrics_scrape_token.strip():
            raise ValueError(
                "METRICS_SCRAPE_TOKEN is required when METRICS_ENABLED=true in production"
            )

        return self


def _load_settings() -> Settings:
    """Build settings, or exit with a readable reason instead of a traceback."""
    try:
        return Settings()
    except ValidationError as exc:
        problems = []
        for error in exc.errors():
            field = ".".join(str(part) for part in error.get("loc", ()) if part != "__root__")
            message = str(error.get("msg", "invalid value")).removeprefix("Value error, ")
            problems.append(f"  - {field.upper() + ': ' if field else ''}{message}")
        sys.stderr.write(
            "FATAL: KshetraNetra configuration is invalid; refusing to start.\n"
            + "\n".join(problems)
            + "\nSee the Deploy checklist in docs/STATUS.md.\n"
        )
        sys.stderr.flush()
        raise SystemExit(1) from None


settings = _load_settings()


def get_redis_url() -> str:
    """Return the single configured Redis URL used by all Redis consumers."""
    return (settings.redis_url or "").strip()


def get_cors_origins() -> list[str]:
    return get_cors_origins_from_value(settings.cors_origins)


def get_cors_origins_from_value(origins: str) -> list[str]:
    return [origin.strip() for origin in origins.split(",") if origin.strip()]


def is_dev_guest_mode_enabled() -> bool:
    """Allow local guest JWT sessions for War Room without full account signup.

    Guest mode is never available in production, whatever the flags say: the
    settings validator already refuses to boot with it enabled, and this guard
    keeps a runtime override from re-opening anonymous account creation.
    """
    if settings.environment.strip().lower() == "production":
        return False
    env_flag = os.getenv("DEV_GUEST_MODE")
    if env_flag == "false":
        return False
    if env_flag == "true":
        return True
    if settings.dev_guest_mode is not None:
        return settings.dev_guest_mode
    return settings.environment == "development"
