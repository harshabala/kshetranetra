import uuid

from app.models.user import User


def test_register_requires_terms_acceptance(client):
    email = f"no-tos-{uuid.uuid4().hex[:8]}@example.com"
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "testpassword123",
            "accept_terms": False,
        },
    )
    assert response.status_code == 422


def test_register_missing_accept_terms_field(client):
    email = f"missing-tos-{uuid.uuid4().hex[:8]}@example.com"
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "testpassword123",
        },
    )
    assert response.status_code == 422


def test_register_stores_tos_accepted_at(client, db):
    email = f"tos-{uuid.uuid4().hex[:8]}@example.com"
    response = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "testpassword123",
            "display_name": "Terms User",
            "accept_terms": True,
        },
    )
    assert response.status_code == 200, response.text

    user = db.query(User).filter(User.email == email).one()
    assert user.tos_accepted_at is not None