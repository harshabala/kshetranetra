"""Regression coverage for backend test configuration isolation."""

import os
import subprocess
import sys
from pathlib import Path


def test_testing_mode_ignores_local_dotenv_with_obsolete_keys(tmp_path):
    """Collection must not parse a developer's local dotenv file in test mode."""
    (tmp_path / ".env").write_text(
        "OBSOLETE_FRONTEND_SETTING=should-not-be-parsed\n"
        "DB_USER=legacy-component-setting\n"
    )
    backend_dir = Path(__file__).resolve().parents[1]
    environment = {
        **os.environ,
        "TESTING": "true",
        "DATABASE_URL": "sqlite+pysqlite:///:memory:",
        "JWT_SECRET": "test-secret",
        "PYTHONPATH": str(backend_dir),
    }

    result = subprocess.run(
        [sys.executable, "-c", "from app.config import Settings; Settings()"],
        cwd=tmp_path,
        env=environment,
        capture_output=True,
        text=True,
        check=False,
    )

    assert result.returncode == 0, result.stderr
