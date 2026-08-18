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
    assert re.search(r"command:\s*\[\"rq\",\s*\"worker\"", worker)
    assert "REDIS_URL: redis://:${REDIS_PASSWORD:?REDIS_PASSWORD required}@redis:6379/0" in worker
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
    assert "$$REDIS_URL" in worker


def test_production_dockerfile_installs_rq_runtime_dependencies():
    dockerfile = (REPO_ROOT / "Dockerfile.prod").read_text()

    assert "COPY backend/pyproject.toml backend/uv.lock ./" in dockerfile
    assert "uv sync --frozen --extra prod" in dockerfile
