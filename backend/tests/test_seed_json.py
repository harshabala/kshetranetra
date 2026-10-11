"""Seed JSON helper and collapsed GET-file routers."""
from fastapi.routing import APIRoute

from app.main import app
from app.routers.seed_json import (
    SEED_ROUTERS,
    load_package_seed,
    load_seed_or_empty,
    seed_file_router,
)


def test_load_package_seed_reads_known_file():
    data = load_package_seed("maritime_chokepoints.json")
    assert isinstance(data, list)
    assert data


def test_load_seed_or_empty_missing_file():
    assert load_seed_or_empty("/tmp/kshetranetra-no-such-seed.json") == []


def test_simple_seed_router_operation_id_preserved():
    router = seed_file_router("/pnt", ["PNT Resilience"], "pnt_resilience.json", "get_pnt")
    routes = [r for r in router.routes if isinstance(r, APIRoute)]
    assert routes[0].operation_id == "get_pnt"
    assert router.prefix == "/pnt"
    assert routes[0].path in ("", "/pnt")


def test_seed_routers_registered_under_api(client, auth_headers):
    assert "/pnt" in SEED_ROUTERS
    response = client.get("/api/pnt", headers=auth_headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)

    units = client.get("/api/units", headers=auth_headers)
    assert units.status_code == 200
    assert isinstance(units.json(), list)


def test_seed_paths_present_in_openapi():
    paths = app.openapi()["paths"]
    assert "/api/pnt" in paths
    assert "/api/chokepoints" in paths
    assert "/api/units" in paths
    assert paths["/api/pnt"]["get"]["operationId"] == "get_pnt"
