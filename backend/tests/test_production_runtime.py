"""Static production runtime wiring checks."""

import re
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]


def _service_block(compose: str, service: str) -> str:
    match = re.search(
        rf"(?ms)^  {re.escape(service)}:\n(.*?)(?=^  [a-zA-Z0-9_-]+:|\Z)",
        compose,
    )
    assert match, f"service {service!r} is missing"
    return match.group(0)


def test_production_backend_uses_prod_dockerfile_and_worker_uses_same_image():
    compose = (REPO_ROOT / "docker-compose.prod.yml").read_text()
    backend = _service_block(compose, "backend")
    worker = _service_block(compose, "worker")

    assert "context: ." in backend
    assert "dockerfile: Dockerfile.prod" in backend
    assert "image: kshetranetra-backend:prod" in backend
    assert "image: kshetranetra-backend:prod" in worker
    assert 'command: ["python", "-m", "app.worker"]' in worker
    assert "generated_media:/app/data/generated" in backend
    assert "generated_media:/app/data/generated" in worker
    assert "REDIS_URL:" not in backend
    assert "REDIS_URL:" not in worker
    # backend, worker and the one-off migrate job share one env anchor.
    assert "environment: *backend-env" in backend
    assert "environment: *backend-env" in worker
    worker = compose.split("services:", 1)[0]  # the x-backend-env anchor body
    for required in (
        "DB_HOST: db",
        "DB_PORT: 5432",
        "DB_USER:",
        "DB_PASSWORD:",
        "DB_NAME:",
        "JWT_SECRET:",
        "CORS_ORIGINS:",
        "ENVIRONMENT: production",
    ):
        assert required in worker


def test_production_worker_restarts_and_has_a_healthcheck():
    compose = (REPO_ROOT / "docker-compose.prod.yml").read_text()
    worker = _service_block(compose, "worker")

    assert "restart: unless-stopped" in worker
    assert "healthcheck:" in worker
    assert "redis-cli" not in worker
    assert 'test: ["CMD", "python", "-c"' in worker
    assert "Redis.from_url(get_redis_url()" in worker


def test_production_dockerfile_installs_rq_runtime_dependencies():
    dockerfile = (REPO_ROOT / "Dockerfile.prod").read_text()

    assert "COPY backend/pyproject.toml backend/uv.lock ./" in dockerfile
    assert "uv sync --frozen --extra prod" in dockerfile


def test_worker_entrypoint_uses_application_redis_url_builder():
    worker = (REPO_ROOT / "backend" / "app" / "worker.py").read_text()

    assert "from app.config import get_redis_url" in worker
    assert "redis_url = get_redis_url()" in worker
    assert "Redis.from_url(redis_url)" in worker
    assert 'Queue("kshetranetra", connection=connection)' in worker


def test_api_runtime_owns_no_redis_recovery_without_duplicate_worker_supervisor():
    main = (REPO_ROOT / "backend" / "app" / "main.py").read_text()
    worker = (REPO_ROOT / "backend" / "app" / "worker.py").read_text()
    recovery = (REPO_ROOT / "backend" / "app" / "services" / "recap_recovery.py").read_text()

    assert "if not get_redis_url():" in main
    assert "start_recap_recovery_supervisor()" in main
    assert "stop_recap_recovery_supervisor(recovery_handle)" in main
    assert "API runtime owns the local recap recovery supervisor" in worker
    assert "Start at most one recovery supervisor per Python runtime" in recovery


def test_production_compose_declares_shared_generated_media_volume():
    compose = (REPO_ROOT / "docker-compose.prod.yml").read_text()

    assert "\n  generated_media:\n" in compose
    assert compose.count("generated_media:/app/data/generated") == 3


def test_production_services_share_telemetry_storage():
    compose = (REPO_ROOT / "docker-compose.prod.yml").read_text()
    backend = _service_block(compose, "backend")
    worker = _service_block(compose, "worker")

    assert "telemetry_data:/app/data/telemetry" in backend
    assert "telemetry_data:/app/data/telemetry" in worker
    assert "\n  telemetry_data:\n" in compose


def test_production_media_volume_is_initialized_for_appuser():
    compose = (REPO_ROOT / "docker-compose.prod.yml").read_text()
    init = _service_block(compose, "media_init")
    backend = _service_block(compose, "backend")
    worker = _service_block(compose, "worker")
    dockerfile = (REPO_ROOT / "Dockerfile.prod").read_text()

    assert 'user: "0:0"' in init
    assert "generated_media:/app/data/generated" in init
    assert "install -d -o 1000 -g 1000 /app/data/generated" in init
    assert "chown -R 1000:1000 /app/data/generated" in init
    assert "media_init:\n        condition: service_completed_successfully" in backend
    assert "media_init:\n        condition: service_completed_successfully" in worker
    assert "RUN mkdir -p /app/data/generated" in dockerfile
    assert "chown -R appuser:appuser /app" in dockerfile
    assert "gosu" in dockerfile
    entrypoint = (REPO_ROOT / "backend" / "docker-entrypoint.sh").read_text()
    assert 'exec gosu appuser "$@"' in entrypoint
    assert 'ENTRYPOINT ["/app/docker-entrypoint.sh"]' in dockerfile


def test_fly_production_defines_worker_and_durable_process_mounts():
    fly = (REPO_ROOT / "fly.toml").read_text()

    assert "[processes]" in fly
    assert 'worker = "python -m app.worker"' in fly
    assert 'source = "generated_media"' in fly
    assert 'source = "telemetry_data"' in fly
    assert 'processes = ["app", "worker"]' in fly
    assert 'processes = ["app"]' in fly
    assert 'MEDIA_STORAGE_REQUIRED = "true"' in fly
    assert "S3_BUCKET" in fly
    assert "S3_SECRET_ACCESS_KEY" in fly


def test_worker_recovers_without_redis_and_runs_rq_scheduler():
    worker = (REPO_ROOT / "backend" / "app" / "worker.py").read_text()

    assert "start_recap_recovery_supervisor()" in worker
    assert "API runtime owns the local recap recovery supervisor" in worker
    assert ".work(with_scheduler=True)" in worker



def test_migrations_run_once_per_deploy_not_per_web_container():
    compose = (REPO_ROOT / "docker-compose.prod.yml").read_text()
    backend = _service_block(compose, "backend")
    migrate = _service_block(compose, "migrate")
    dockerfile = (REPO_ROOT / "Dockerfile.prod").read_text()
    fly = (REPO_ROOT / "fly.toml").read_text()
    entrypoint = (REPO_ROOT / "backend" / "docker-entrypoint.sh").read_text()

    assert 'command: ["alembic", "upgrade", "head"]' in migrate
    assert "environment: *backend-env" in migrate
    assert "migrate:\n        condition: service_completed_successfully" in backend
    assert "alembic" not in backend
    cmd_line = [line for line in dockerfile.splitlines() if line.startswith("CMD")][0]
    assert "alembic" not in cmd_line
    assert 'release_command = "alembic upgrade head"' in fly
    processes = fly.split("[processes]", 1)[1].split("\n\n", 1)[0]
    assert "alembic" not in processes
    assert 'RUN_MIGRATIONS:-false' in entrypoint
