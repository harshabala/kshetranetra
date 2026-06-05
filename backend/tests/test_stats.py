def test_public_stats_no_auth(client):
    response = client.get("/api/stats/public")
    assert response.status_code == 200
    data = response.json()
    assert "total_scenarios" in data
    assert "total_runs" in data
    assert "active_theaters" in data