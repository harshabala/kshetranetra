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