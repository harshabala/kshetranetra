"""Shipping lane routes: static paths must not be swallowed by /{lane_id}."""


def test_choke_points_route_is_reachable(client, auth_headers):
    resp = client.get("/api/shipping/choke-points", headers=auth_headers)
    assert resp.status_code == 200
    lanes = resp.json()
    assert lanes
    assert all(lane["choke_point"] is True for lane in lanes)


def test_lane_by_id_and_unknown_lane(client, auth_headers):
    lanes = client.get("/api/shipping/", headers=auth_headers).json()
    first = lanes[0]["id"]
    assert client.get(f"/api/shipping/{first}", headers=auth_headers).json()["id"] == first
    assert client.get("/api/shipping/no-such-lane", headers=auth_headers).status_code == 404
