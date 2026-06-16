"""Nuclear router: JSON fallback when DB empty; DB-backed when seeded."""

import uuid

from app.models.nuclear_arsenal import NuclearArsenal


def test_nuclear_empty_db_uses_json(client_db, auth_headers):
    resp = client_db.get("/api/nuclear/", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    assert "country" in data[0]


def test_nuclear_db_backed_when_seeded(client_db, db, auth_headers):
    db.query(NuclearArsenal).delete()
    db.add(
        NuclearArsenal(
            id=uuid.uuid4(),
            country_iso="TST",
            warhead_type="strategic",
            delivery_system="ICBM",
            quantity=0,
            status="deployed",
            specs={
                "country": "TST",
                "total_warheads": 99,
                "deployed": 42,
                "triad": {"land": {}, "sea": {}, "air": {}},
                "doctrine": "Test",
                "delivery_systems_modernization": 0.5,
            },
        )
    )
    db.commit()

    resp = client_db.get("/api/nuclear/", headers=auth_headers)
    assert resp.status_code == 200
    data = resp.json()
    assert any(a.get("country") == "TST" and a.get("total_warheads") == 99 for a in data)

    stats = client_db.get("/api/nuclear/stats/global", headers=auth_headers)
    assert stats.status_code == 200
    assert stats.json()["total_global_warheads"] >= 99


def test_nuclear_admin_crud(client_db, db, admin_headers, auth_headers):
    db.query(NuclearArsenal).delete()
    db.commit()

    create = client_db.post(
        "/api/nuclear/",
        json={
            "country": "TST",
            "total_warheads": 10,
            "deployed": 4,
            "doctrine": "Test NFU",
            "delivery_systems_modernization": 0.25,
        },
        headers=admin_headers,
    )
    assert create.status_code == 201
    assert create.json()["country"] == "TST"

    update = client_db.put(
        "/api/nuclear/TST",
        json={"total_warheads": 12, "doctrine": "Updated"},
        headers=admin_headers,
    )
    assert update.status_code == 200
    assert update.json()["total_warheads"] == 12

    read = client_db.get("/api/nuclear/TST", headers=auth_headers)
    assert read.status_code == 200
    assert read.json()["doctrine"] == "Updated"

    delete = client_db.delete("/api/nuclear/TST", headers=admin_headers)
    assert delete.status_code == 204