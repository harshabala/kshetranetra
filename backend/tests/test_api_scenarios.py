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
