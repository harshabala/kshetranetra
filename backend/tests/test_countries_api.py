"""Country profile API, grounded in the supply-chain, nuclear and cyber seeds."""


def test_country_list_includes_budget_from_seed(client, auth_headers):
    response = client.get("/api/countries", headers=auth_headers)
    assert response.status_code == 200
    by_code = {row["code"]: row for row in response.json()}
    assert by_code["IND"]["name"] == "India"
    assert by_code["IND"]["budget"].startswith("$") and by_code["IND"]["budget"].endswith("B")
    # Countries without a supply-chain seed row have no budget rather than a guess.
    assert by_code["JPN"].get("budget") is None


def test_country_profile_merges_seed_intelligence(client, auth_headers):
    response = client.get("/api/countries/ind", headers=auth_headers)
    assert response.status_code == 200
    profile = response.json()
    assert profile["code"] == "IND"
    intel = profile["intelligence"]
    assert intel["economic"]["defense_budget_usd_bn"] > 0
    assert intel["economic"]["primary_suppliers"]
    assert intel["nuclear"]["total_warheads"] > 0
    assert intel["nuclear"]["delivery_systems"]
    assert 0 < intel["cyber"]["offensive_tier"] <= 1


def test_country_profile_without_every_seed_still_loads(client, auth_headers):
    response = client.get("/api/countries/JPN", headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["intelligence"] == {}


def test_unknown_country_is_404(client, auth_headers):
    response = client.get("/api/countries/XXX", headers=auth_headers)
    assert response.status_code == 404


def test_country_equipment_lists_head_to_head_entries(client, auth_headers):
    response = client.get("/api/countries/IND/equipment", headers=auth_headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)
