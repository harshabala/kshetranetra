"""Tests for the military bases endpoint."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_bases_returns_data(auth_headers):
    """GET /api/bases should return a non-empty list."""
    res = client.get("/api/bases", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, list)
    assert len(data) > 0
    # Check shape of first entry
    first = data[0]
    assert "name" in first
    assert "lat" in first
    assert "lng" in first
    assert "country" in first
    assert "base_type" in first


def test_bases_filter_by_type_naval(auth_headers):
    """Filter by type=naval should return only naval bases."""
    res = client.get("/api/bases?type=naval", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    for base in data:
        assert base["base_type"] == "naval"


def test_bases_filter_by_type_air(auth_headers):
    """Filter by type=air should return only air bases."""
    res = client.get("/api/bases?type=air", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) > 0
    for base in data:
        assert base["base_type"] == "air"


def test_bases_filter_by_country(auth_headers):
    """Filter by country should return only matching country bases."""
    res = client.get("/api/bases?type=all&country=USA", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    # All returned should match the country
    for base in data:
        assert base["country"] == "USA"


def test_bases_filter_naval_and_country(auth_headers):
    """Combined filter: type=naval + country."""
    res = client.get("/api/bases?type=naval&country=IND", headers=auth_headers)
    assert res.status_code == 200
    data = res.json()
    for base in data:
        assert base["base_type"] == "naval"
        assert base["country"] == "IND"
