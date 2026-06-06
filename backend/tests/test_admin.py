"""Tests for admin refresh and ingestion-status endpoints."""

from datetime import UTC, datetime
from unittest.mock import patch


from app.database import SessionLocal
from app.models.ingestion import DataIngestionLog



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
    @patch("app.routers.admin._run_refresh_in_background")
    def test_full_refresh_returns_queued(self, mock_refresh, client, admin_headers):
        resp = client.post("/api/admin/refresh", headers=admin_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "refresh_queued"
        assert body["source"] == "all"
        assert "queued_at" in body

    @patch("app.routers.admin._run_refresh_in_background")
    def test_source_refresh_returns_queued(self, mock_refresh, client, admin_headers):
        resp = client.post("/api/admin/refresh/world_bank", headers=admin_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert body["status"] == "refresh_queued"
        assert body["source"] == "world_bank"

    @patch("app.routers.admin._run_refresh_in_background")
    def test_source_refresh_news(self, mock_refresh, client, admin_headers):
        resp = client.post("/api/admin/refresh/news", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["source"] == "news"

    @patch("app.routers.admin._run_refresh_in_background")
    def test_source_refresh_conflict(self, mock_refresh, client, admin_headers):
        resp = client.post("/api/admin/refresh/conflict", headers=admin_headers)
        assert resp.status_code == 200
        assert resp.json()["source"] == "conflict"

    def test_invalid_source_returns_400(self, client, admin_headers):
        resp = client.post("/api/admin/refresh/invalid_source", headers=admin_headers)
        assert resp.status_code == 400
        assert "Unknown source" in resp.json()["detail"]


class TestIngestionStatus:
    def test_ingestion_status_returns_list(self, client, admin_headers):
        resp = client.get("/api/admin/ingestion-status", headers=admin_headers)
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)

    def test_ingestion_status_includes_seeded_log(self, client, admin_headers):
        _seed_ingestion_log(source="world_bank", status="success", records=10)
        resp = client.get("/api/admin/ingestion-status", headers=admin_headers)
        assert resp.status_code == 200
        entries = resp.json()
        sources = [e["source"] for e in entries]
        assert "world_bank" in sources
        wb_entry = next(e for e in entries if e["source"] == "world_bank")
        assert wb_entry["status"] == "success"
        assert wb_entry["records_updated"] == 10

    def test_ingestion_status_multiple_sources(self, client, admin_headers):
        _seed_ingestion_log(source="news", status="success", records=3)
        _seed_ingestion_log(source="conflict", status="failed", records=0)
        resp = client.get("/api/admin/ingestion-status", headers=admin_headers)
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


class TestReseedDomains:
    def test_reseed_domains_returns_results(self, client, admin_headers):
        resp = client.post("/api/admin/reseed-domains", headers=admin_headers)
        assert resp.status_code == 200
        body = resp.json()
        assert "reseeded" in body
        assert isinstance(body["reseeded"], dict)
        expected_keys = {
            "nuclear",
            "sanctions",
            "global_bases",
            "exercises",
            "treaties",
            "force_profiles",
        }
        assert set(body["reseeded"].keys()) == expected_keys
