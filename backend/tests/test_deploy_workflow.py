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
    assert "FLY_SMOKE_TOKEN" in workflow
    assert "Authorization: Bearer $FLY_SMOKE_TOKEN" in workflow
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
