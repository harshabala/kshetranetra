from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "online"


def test_create_scenario():
    response = client.post("/api/scenarios", json={"prompt": "India vs China border war"})
    assert response.status_code == 200
    data = response.json()
    assert data["prompt_text"] == "India vs China border war"
    assert data["status"] == "enriching"
    assert data["id"] is not None


def test_list_scenarios():
    response = client.get("/api/scenarios")
    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_clone_scenario():
    create_resp = client.post("/api/scenarios", json={"prompt": "Taiwan strait blockade"})
    assert create_resp.status_code == 200
    source = create_resp.json()

    clone_resp = client.post(f"/api/scenarios/{source['id']}/clone")
    assert clone_resp.status_code == 200
    clone = clone_resp.json()

    assert clone["id"] != source["id"]
    assert clone["prompt_text"] == source["prompt_text"]
    assert clone["time_resolution"] == source["time_resolution"]
    assert clone["status"] == "draft"


def test_clone_nonexistent_scenario_returns_404():
    import uuid

    fake_id = str(uuid.uuid4())
    response = client.post(f"/api/scenarios/{fake_id}/clone")
    assert response.status_code == 404
