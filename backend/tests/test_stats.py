def test_public_stats_no_auth(client):
    response = client.get("/api/stats/public")
    assert response.status_code == 200
    data = response.json()
    assert "total_scenarios" in data
    assert "total_runs" in data
    assert "active_theaters" in data


def test_live_analytics_no_auth(client):
    response = client.get("/api/analytics/live")
    assert response.status_code == 200
    data = response.json()
    assert set(data.keys()) == {
        "active_simulations",
        "total_simulations",
        "total_scenarios",
        "registered_users",
    }
    for value in data.values():
        assert isinstance(value, int)
        assert value >= 0