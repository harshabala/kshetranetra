"""Tests for admin refresh and ingestion-status endpoints."""

from datetime import UTC, datetime
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models.ingestion import DataIngestionLog
from app.models.user import User
from app.services.auth_service import AuthService

client = TestClient(app)
unauthenticated_client = TestClient(app)


def _auth_headers(*, role: str = "admin") -> dict[str, str]:
    db = SessionLocal()
    try:
        email = f"{role}@example.com"
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(
                email=email,
                hashed_password="not-used-in-token-tests",
                role=role,
                is_active=True,
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        token = AuthService.create_access_token(str(user.id), user.email)
        return {"Authorization": f"Bearer {token}"}
    finally:
        db.close()


client.headers.update(_auth_headers())


def _seed_ingestion_log(source: str = "world_bank", status: str = "success", records: int = 5):
    db = SessionLocal()
    try:
        log = DataIngestionLog(
            source=source,
            entity_type="refresh",
            last_pulled_at=datetime.now(UTC),
            records_updated=records,
            status=status,
        )
        db.add(log)
        db.commit()
        return str(log.id)
    finally:
        db.close()


class TestRefreshEndpoints:
    def test_refresh_requires_authentication(self):
        resp = unauthenticated_client.post("/api/admin/refresh")
        assert resp.status_code == 401

    def test_refresh_requires_admin_role(self):
        resp = unauthenticated_client.post(
            "/api/admin/refresh",
            headers=_auth_headers(role="user"),
        )
        assert resp.status_code == 403
        assert resp.json()["detail"] == "Admin access required"

    @patch("app.routers.admin._run_refresh_in_background")
    def test_full_refresh_returns_queued(self, mock_refresh):
        resp = client.post("/api/admin/refresh")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "refresh_queued"
        assert body["source"] == "all"
        assert "queued_at" in body

    @patch("app.routers.admin._run_refresh_in_background")
    def test_source_refresh_returns_queued(self, mock_refresh):
        resp = client.post("/api/admin/refresh/world_bank")
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "refresh_queued"
        assert body["source"] == "world_bank"

    @patch("app.routers.admin._run_refresh_in_background")
    def test_source_refresh_news(self, mock_refresh):
        resp = client.post("/api/admin/refresh/news")
        assert resp.status_code == 200
        assert resp.json()["source"] == "news"

    @patch("app.routers.admin._run_refresh_in_background")
    def test_source_refresh_conflict(self, mock_refresh):
        resp = client.post("/api/admin/refresh/conflict")
        assert resp.status_code == 200
        assert resp.json()["source"] == "conflict"

    def test_invalid_source_returns_400(self):
        resp = client.post("/api/admin/refresh/invalid_source")
        assert resp.status_code == 400
        assert "Unknown source" in resp.json()["detail"]


class TestIngestionStatus:
    def test_ingestion_status_requires_authentication(self):
        resp = unauthenticated_client.get("/api/admin/ingestion-status")
        assert resp.status_code == 401

    def test_ingestion_status_returns_list(self):
        resp = client.get("/api/admin/ingestion-status")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_ingestion_status_includes_seeded_log(self):
        _seed_ingestion_log(source="world_bank", status="success", records=10)
        resp = client.get("/api/admin/ingestion-status")
        assert resp.status_code == 200
        entries = resp.json()
        sources = [e["source"] for e in entries]
        assert "world_bank" in sources
        wb_entry = next(e for e in entries if e["source"] == "world_bank")
        assert wb_entry["status"] == "success"
        assert wb_entry["records_updated"] == 10

    def test_ingestion_status_multiple_sources(self):
        _seed_ingestion_log(source="news", status="success", records=3)
        _seed_ingestion_log(source="conflict", status="failed", records=0)
        resp = client.get("/api/admin/ingestion-status")
        assert resp.status_code == 200
        entries = resp.json()
        sources = [e["source"] for e in entries]
        assert "news" in sources
        assert "conflict" in sources


class TestEnrichmentScheduler:
    @patch("app.services.enrichment_scheduler._refresh_world_bank", return_value=5)
    @patch("app.services.enrichment_scheduler._refresh_news", return_value=3)
    @patch("app.services.enrichment_scheduler._refresh_conflict", return_value=2)
    def test_run_refresh_all(self, mock_conflict, mock_news, mock_wb):
        from app.services.enrichment_scheduler import run_refresh

        db = SessionLocal()
        try:
            results = run_refresh(source=None, db=db)
            assert results["world_bank"] == "success"
            assert results["news"] == "success"
            assert results["conflict"] == "success"
            mock_wb.assert_called_once()
            mock_news.assert_called_once()
            mock_conflict.assert_called_once()
        finally:
            db.close()

    @patch("app.services.enrichment_scheduler._refresh_world_bank", return_value=5)
    def test_run_refresh_single_source(self, mock_wb):
        from app.services.enrichment_scheduler import run_refresh

        db = SessionLocal()
        try:
            results = run_refresh(source="world_bank", db=db)
            assert results == {"world_bank": "success"}
            mock_wb.assert_called_once()
        finally:
            db.close()

    def test_run_refresh_invalid_source(self):
        from app.services.enrichment_scheduler import run_refresh

        import pytest

        with pytest.raises(ValueError, match="Unknown source"):
            run_refresh(source="bad_source", db=None)

    @patch("app.services.enrichment_scheduler._refresh_world_bank", side_effect=RuntimeError("API down"))
    def test_run_refresh_handles_error(self, mock_wb):
        from app.services.enrichment_scheduler import run_refresh

        db = SessionLocal()
        try:
            results = run_refresh(source="world_bank", db=db)
            assert results["world_bank"] == "failed"
        finally:
            db.close()
