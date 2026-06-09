



def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "online"


def test_create_scenario_requires_auth(client):
    response = client.post(
        "/api/scenarios", json={"prompt": "India vs China border war"}
    )
    assert response.status_code == 401


def test_create_scenario(client, auth_headers):
    response = client.post(
        "/api/scenarios",
        json={"prompt": "India vs China border war"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["prompt_text"] == "India vs China border war"
    assert data["status"] == "enriching"
    assert data["id"] is not None


def test_list_scenarios_requires_auth(client):
    response = client.get("/api/scenarios")
    assert response.status_code == 401


def test_list_scenarios(client, auth_headers):
    client.post(
        "/api/scenarios",
        json={"prompt": "First scenario"},
        headers=auth_headers,
    )
    response = client.get("/api/scenarios", headers=auth_headers)
    assert response.status_code == 200
    assert isinstance(response.json(), list)
    assert len(response.json()) >= 1


def test_list_scenarios_isolated_per_user(client):
    user_a = client.post(
        "/api/auth/register",
        json={
            "email": f"a-{__import__('uuid').uuid4().hex[:8]}@example.com",
            "password": "testpassword123",
            "accept_terms": True,
        },
    ).json()
    user_b = client.post(
        "/api/auth/register",
        json={
            "email": f"b-{__import__('uuid').uuid4().hex[:8]}@example.com",
            "password": "testpassword123",
            "accept_terms": True,
        },
    ).json()
    def _auth_headers(token: str) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {token}",
            "Cookie": f"kshetra_token={token}",
        }

    headers_a = _auth_headers(user_a["access_token"])
    headers_b = _auth_headers(user_b["access_token"])

    client.post(
        "/api/scenarios",
        json={"prompt": "User A only"},
        headers=headers_a,
    )
    list_b = client.get("/api/scenarios", headers=headers_b).json()
    assert all(s["prompt_text"] != "User A only" for s in list_b)


def test_clone_scenario(client, auth_headers):
    create_resp = client.post(
        "/api/scenarios",
        json={"prompt": "Taiwan strait blockade"},
        headers=auth_headers,
    )
    assert create_resp.status_code == 200
    source = create_resp.json()

    clone_resp = client.post(
        f"/api/scenarios/{source['id']}/clone", headers=auth_headers
    )
    assert clone_resp.status_code == 200
    clone = clone_resp.json()

    assert clone["id"] != source["id"]
    assert clone["prompt_text"] == source["prompt_text"]
    assert clone["time_resolution"] == source["time_resolution"]
    assert clone["status"] == "draft"


def test_clone_nonexistent_scenario_returns_404(client, auth_headers):
    import uuid

    fake_id = str(uuid.uuid4())
    response = client.post(
        f"/api/scenarios/{fake_id}/clone", headers=auth_headers
    )
    assert response.status_code == 404