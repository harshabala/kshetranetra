"""Static safety checks for the production deploy workflow."""

import re
from pathlib import Path


def test_deploy_workflow_polls_readiness_smokes_and_rolls_back():
    workflow = (Path(__file__).resolve().parents[2] / ".github/workflows/deploy.yml").read_text()

    assert re.search(r"superfly/flyctl-actions/setup-flyctl@[0-9a-f]{40}", workflow)
    assert "for attempt in" in workflow
    assert "flyctl status" in workflow
    assert "curl --fail" in workflow
    assert "flyctl releases rollback" in workflow
    assert "trap rollback" in workflow
