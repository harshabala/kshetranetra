"""Static safety checks for the production deploy workflow."""

import re
from pathlib import Path


def test_deploy_workflow_polls_readiness_smokes_and_rolls_back():
    workflow = (Path(__file__).resolve().parents[2] / ".github/workflows/deploy.yml").read_text()

    assert re.search(r"actions/checkout@[0-9a-f]{40}", workflow)
    assert re.search(r"superfly/flyctl-actions/setup-flyctl@[0-9a-f]{40}", workflow)
    assert "for attempt in" in workflow
    assert "flyctl status" in workflow
    assert "curl --fail" in workflow
    assert "/api/health" in workflow
    assert "FLY_SMOKE_TOKEN" not in workflow
    assert "Authorization: Bearer $smoke_token" in workflow
    assert "/api/auth/me" in workflow
    assert "/api/wargame/smoke/recap-dispatch" in workflow
    assert "/recap/status" in workflow
    assert 'status == "ready"' in workflow
    assert "recap/video" in workflow
    assert "wargame/start" in workflow or "smoke/recap-dispatch" in workflow
    assert "Validate durable production storage configuration" in workflow
    assert 'S3_SECRET_ACCESS_KEY' in workflow
    assert "jq --exit-status" in workflow
    assert "flyctl releases rollback" in workflow
    assert "trap rollback" in workflow


def test_ci_pins_every_github_action_to_an_immutable_sha():
    workflow = (Path(__file__).resolve().parents[2] / ".github/workflows/ci.yml").read_text()
    action_refs = re.findall(r"^\s*-?\s*uses:\s+[^\s]+@([^\s]+)", workflow, re.MULTILINE)

    assert action_refs
    assert all(re.fullmatch(r"[0-9a-f]{40}", ref) for ref in action_refs)
    assert "actions/checkout@v4" not in workflow
    assert "astral-sh/setup-uv@v5" not in workflow
    assert "actions/setup-node@v4" not in workflow
    assert "actions/upload-artifact@v4" not in workflow


def test_deploy_skips_cleanly_without_fly_token_and_checks_required_secrets():
    workflow = (Path(__file__).resolve().parents[2] / ".github/workflows/deploy.yml").read_text()

    assert 'if [[ -z "${FLY_API_TOKEN}" ]]' in workflow
    assert "::notice title=Deploy skipped::" in workflow
    # Every step after the gate is conditional on it.
    after_gate = workflow.split("id: gate", 1)[1].split("\n      - ")[1:]
    assert after_gate and all("steps.gate.outputs.enabled == 'true'" in step for step in after_gate)
    for secret in ("JWT_SECRET", "SETTINGS_ENCRYPTION_KEY", "REDIS_URL", "DATABASE_URL"):
        assert f'"{secret}"' in workflow
    # First deploy has no previous release to roll back to.
    assert "No previous Fly release" in workflow



def test_deploy_smoke_logs_in_fresh_without_leaking_credentials():
    workflow = (Path(__file__).resolve().parents[2] / ".github/workflows/deploy.yml").read_text()

    assert "secrets.FLY_SMOKE_EMAIL" in workflow
    assert "secrets.FLY_SMOKE_PASSWORD" in workflow
    assert "/api/auth/login" in workflow
    assert 'echo "::add-mask::$smoke_token"' in workflow
    # The mask is registered before the token is first used.
    assert workflow.index("::add-mask::$smoke_token") < workflow.index("Bearer $smoke_token")
    # Credentials travel via jq/stdin (--data @-), never on a command line.
    assert "--data @-" in workflow
    assert "--arg password \"$FLY_SMOKE_PASSWORD\"" in workflow
    for line in workflow.splitlines():
        if "curl" in line:
            assert "FLY_SMOKE_PASSWORD" not in line
        if line.strip().startswith("echo"):
            assert "FLY_SMOKE_PASSWORD" not in line.replace("FLY_SMOKE_PASSWORD (see", "")
