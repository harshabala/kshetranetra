"""Every literal GET route must be reachable.

Starlette matches routes in registration order, so a ``/{item_id}`` route
declared before ``/summary`` on the same router silently answers every
``/summary`` request (usually with a 404 or a validation error).

The check routes real (unauthenticated) requests through the app and reads
which route the router selected; protected endpoints stop at the auth
dependency, so no handler work runs for them.
"""

from fastapi.testclient import TestClient

from app.main import app


def _literal_get_paths() -> list[str]:
    return [
        path
        for path, operations in app.openapi()["paths"].items()
        if "{" not in path and "get" in operations
    ]


def _selected_route_paths(paths: list[str]) -> dict[str, str | None]:
    selected: dict[str, str | None] = {}

    async def recording_app(scope, receive, send):
        await app(scope, receive, send)
        if scope["type"] == "http":
            route = scope.get("route")
            selected[scope["path"]] = getattr(route, "path", None)

    with TestClient(recording_app, raise_server_exceptions=False) as client:
        for path in paths:
            client.get(path)
    return selected


def test_literal_get_routes_are_discovered():
    assert "/api/shipping/choke-points" in _literal_get_paths()


def test_no_literal_get_route_is_shadowed_by_a_parameter_route():
    paths = _literal_get_paths()
    selected = _selected_route_paths(paths)
    shadowed = {
        path: chosen
        for path, chosen in selected.items()
        # Route paths here are relative to their router's prefix; a literal
        # request answered by a templated route is the bug.
        if chosen is not None and "{" in chosen
    }
    assert shadowed == {}


def test_no_route_repeats_the_api_prefix():
    doubled = [path for path in app.openapi()["paths"] if path.startswith("/api/api/")]
    assert doubled == []


def test_country_list_is_served_at_api_countries(client, auth_headers):
    response = client.get("/api/countries", headers=auth_headers)
    assert response.status_code == 200


def test_literal_route_beside_a_parameter_route_reaches_its_handler(client, auth_headers):
    response = client.get("/api/shipping/choke-points", headers=auth_headers)
    assert response.status_code == 200
    assert all(lane.get("choke_point") is True for lane in response.json())
