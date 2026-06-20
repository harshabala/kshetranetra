"""Comprehensive tests for POST /api/admin/scenarios/bulk-delete."""

import uuid

from fastapi.testclient import TestClient

from app.database import SessionLocal
from app.main import app
from app.models.annotation import MapAnnotation
from app.models.chat import ChatMessage, UserNote
from app.models.drawing import MapDrawing
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.scenario import Scenario
from app.models.simulation import SimulationEvent, SimulationRun
from app.models.user import User
from app.services.auth_service import AuthService

client = TestClient(app)
unauthenticated_client = TestClient(app)

BULK_DELETE_URL = "/api/admin/scenarios/bulk-delete"


def _auth_headers(*, role: str = "admin") -> dict[str, str]:
    db = SessionLocal()
    try:
        email = f"{role}.bulk@example.com"
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(
                email=email,
                hashed_password="not-used-in-token-tests",
                role=role,
                is_active=True,
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        token = AuthService.create_access_token(str(user.id), user.email)
        return {"Authorization": f"Bearer {token}"}
    finally:
        db.close()


client.headers.update(_auth_headers())


def _make_scenario(db, **kwargs):
    s = Scenario(prompt_text=kwargs.get("prompt_text", "test scenario"))
    db.add(s)
    db.flush()
    return s


def _make_run(db, scenario_id, **kwargs):
    r = SimulationRun(scenario_id=scenario_id, **kwargs)
    db.add(r)
    db.flush()
    return r


def _make_event(db, run_id, step=1):
    e = SimulationEvent(
        run_id=run_id,
        step_number=step,
        event_type="movement",
        description="test event",
        sim_time=f"Day {step}",
    )
    db.add(e)
    db.flush()
    return e


def _make_chat_message(db, run_id):
    m = ChatMessage(run_id=run_id, role="user", content="test message")
    db.add(m)
    db.flush()
    return m


def _make_user_note(db, scenario_id=None, run_id=None):
    n = UserNote(scenario_id=scenario_id, run_id=run_id, content="test note")
    db.add(n)
    db.flush()
    return n


def _make_annotation(db, run_id, step=1):
    a = MapAnnotation(
        run_id=run_id,
        latitude=28.6,
        longitude=77.2,
        title="Test Annotation",
        content="test content",
        step_number=step,
    )
    db.add(a)
    db.flush()
    return a


def _make_force_position(db, run_id, country_id, step=1):
    fp = ForcePosition(
        run_id=run_id,
        step_number=step,
        country_id=country_id,
        unit_type="army",
        label="Test Unit",
        latitude=28.6,
        longitude=77.2,
        strength=0.8,
        status="deployed",
    )
    db.add(fp)
    db.flush()
    return fp


def _make_drawing(db, run_id, step=1):
    drawing = MapDrawing(
        run_id=run_id,
        drawing_type="polygon",
        coordinates=[[28.6, 77.2], [29.1, 77.8], [28.9, 78.2]],
        label="Test Drawing",
        step_number=step,
    )
    db.add(drawing)
    db.flush()
    return drawing


def _make_supply_line(db, run_id, country_id, step=1):
    sl = SupplyLine(
        run_id=run_id,
        step_number=step,
        country_id=country_id,
        from_lat=28.6,
        from_lng=77.2,
        to_lat=30.0,
        to_lng=78.0,
        label="Test Supply Route",
        route_type="land",
        status="active",
    )
    db.add(sl)
    db.flush()
    return sl


def _make_air_defense(db, run_id, country_id, step=1):
    ad = AirDefenseZone(
        run_id=run_id,
        step_number=step,
        country_id=country_id,
        center_lat=28.6,
        center_lng=77.2,
        radius_km=200.0,
        system_name="S-400",
        status="active",
    )
    db.add(ad)
    db.flush()
    return ad


def _count(db, model):
    return db.query(model).count()


def _count_by_id(db, model, id_col, ids):
    return db.query(model).filter(id_col.in_(ids)).count()


class TestBulkDeleteBasic:
    """Test basic deletion of scenarios with no related data."""

    def test_requires_authentication(self):
        resp = unauthenticated_client.post(BULK_DELETE_URL, json={"scenario_ids": [str(uuid.uuid4())]})
        assert resp.status_code == 401

    def test_requires_admin_role(self):
        resp = unauthenticated_client.post(
            BULK_DELETE_URL,
            json={"scenario_ids": [str(uuid.uuid4())]},
            headers=_auth_headers(role="user"),
        )
        assert resp.status_code == 403
        assert resp.json()["detail"] == "Admin access required"

    def test_delete_single_scenario(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            db.commit()
            sid = s.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(Scenario).filter(Scenario.id == sid).count() == 0
        finally:
            db.close()

    def test_delete_multiple_scenarios(self):
        db = SessionLocal()
        try:
            s1 = _make_scenario(db)
            s2 = _make_scenario(db)
            db.commit()
            ids = [str(s1.id), str(s2.id)]

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": ids})
            assert resp.status_code == 204

            assert _count_by_id(db, Scenario, Scenario.id, [s1.id, s2.id]) == 0
        finally:
            db.close()


class TestBulkDeleteCascadeRunsEventsChat:
    """Test cascade deletion with runs, events, and chat messages."""

    def test_deletes_runs_and_events(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            e = _make_event(db, r.id)
            db.commit()
            sid, rid, eid = s.id, r.id, e.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(Scenario).filter(Scenario.id == sid).count() == 0
            assert db.query(SimulationRun).filter(SimulationRun.id == rid).count() == 0
            assert db.query(SimulationEvent).filter(SimulationEvent.id == eid).count() == 0
        finally:
            db.close()

    def test_deletes_chat_messages(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            m = _make_chat_message(db, r.id)
            db.commit()
            sid, rid, mid = s.id, r.id, m.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(ChatMessage).filter(ChatMessage.id == mid).count() == 0
        finally:
            db.close()

    def test_deletes_user_notes_by_scenario(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            n = _make_user_note(db, scenario_id=s.id)
            db.commit()
            sid, nid = s.id, n.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(UserNote).filter(UserNote.id == nid).count() == 0
        finally:
            db.close()

    def test_deletes_user_notes_by_run(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            n = _make_user_note(db, run_id=r.id)
            db.commit()
            sid, nid = s.id, n.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(UserNote).filter(UserNote.id == nid).count() == 0
        finally:
            db.close()


class TestBulkDeleteMapAnnotations:
    """Test cascade deletion with map annotations -- the original bug case."""

    def test_deletes_annotations_before_runs(self):
        """This is the exact bug: MapAnnotation has FK to simulation_runs.id.
        Without deleting annotations first, deleting the run causes IntegrityError."""
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            a = _make_annotation(db, r.id)
            db.commit()
            sid, rid, aid = s.id, r.id, a.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(MapAnnotation).filter(MapAnnotation.id == aid).count() == 0
            assert db.query(SimulationRun).filter(SimulationRun.id == rid).count() == 0
            assert db.query(Scenario).filter(Scenario.id == sid).count() == 0
        finally:
            db.close()

    def test_deletes_multiple_annotations_per_run(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            a1 = _make_annotation(db, r.id, step=1)
            a2 = _make_annotation(db, r.id, step=2)
            a3 = _make_annotation(db, r.id, step=3)
            db.commit()
            sid = s.id
            ann_ids = [a1.id, a2.id, a3.id]

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert _count_by_id(db, MapAnnotation, MapAnnotation.id, ann_ids) == 0
        finally:
            db.close()


class TestBulkDeleteMapDrawings:
    def test_deletes_drawings_before_runs(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            drawing = _make_drawing(db, r.id)
            db.commit()
            sid, rid, drawing_id = s.id, r.id, drawing.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(MapDrawing).filter(MapDrawing.id == drawing_id).count() == 0
            assert db.query(SimulationRun).filter(SimulationRun.id == rid).count() == 0
        finally:
            db.close()


class TestBulkDeleteMapLayers:
    """Test cascade deletion with force positions, supply lines, air defense zones."""

    def test_deletes_force_positions(self):
        db = SessionLocal()
        try:
            country_id = uuid.uuid4()
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            fp = _make_force_position(db, r.id, country_id)
            db.commit()
            sid, fpid = s.id, fp.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(ForcePosition).filter(ForcePosition.id == fpid).count() == 0
        finally:
            db.close()

    def test_deletes_supply_lines(self):
        db = SessionLocal()
        try:
            country_id = uuid.uuid4()
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            sl = _make_supply_line(db, r.id, country_id)
            db.commit()
            sid, slid = s.id, sl.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(SupplyLine).filter(SupplyLine.id == slid).count() == 0
        finally:
            db.close()

    def test_deletes_air_defense_zones(self):
        db = SessionLocal()
        try:
            country_id = uuid.uuid4()
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            ad = _make_air_defense(db, r.id, country_id)
            db.commit()
            sid, adid = s.id, ad.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(AirDefenseZone).filter(AirDefenseZone.id == adid).count() == 0
        finally:
            db.close()

    def test_deletes_all_map_layer_types_together(self):
        """Full cascade: annotations, force positions, supply lines, air defense, events, chat."""
        db = SessionLocal()
        try:
            country_id = uuid.uuid4()
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            a = _make_annotation(db, r.id)
            d = _make_drawing(db, r.id)
            fp = _make_force_position(db, r.id, country_id)
            sl = _make_supply_line(db, r.id, country_id)
            ad = _make_air_defense(db, r.id, country_id)
            e = _make_event(db, r.id)
            m = _make_chat_message(db, r.id)
            n1 = _make_user_note(db, scenario_id=s.id)
            n2 = _make_user_note(db, run_id=r.id)
            db.commit()

            sid = s.id
            all_ids = {
                "annotation": a.id,
                "drawing": d.id,
                "force_position": fp.id,
                "supply_line": sl.id,
                "air_defense": ad.id,
                "event": e.id,
                "chat": m.id,
                "note1": n1.id,
                "note2": n2.id,
                "run": r.id,
            }

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(sid)]})
            assert resp.status_code == 204

            assert db.query(MapAnnotation).filter(MapAnnotation.id == all_ids["annotation"]).count() == 0
            assert db.query(MapDrawing).filter(MapDrawing.id == all_ids["drawing"]).count() == 0
            assert db.query(ForcePosition).filter(ForcePosition.id == all_ids["force_position"]).count() == 0
            assert db.query(SupplyLine).filter(SupplyLine.id == all_ids["supply_line"]).count() == 0
            assert db.query(AirDefenseZone).filter(AirDefenseZone.id == all_ids["air_defense"]).count() == 0
            assert db.query(SimulationEvent).filter(SimulationEvent.id == all_ids["event"]).count() == 0
            assert db.query(ChatMessage).filter(ChatMessage.id == all_ids["chat"]).count() == 0
            assert db.query(UserNote).filter(UserNote.id == all_ids["note1"]).count() == 0
            assert db.query(UserNote).filter(UserNote.id == all_ids["note2"]).count() == 0
            assert db.query(SimulationRun).filter(SimulationRun.id == all_ids["run"]).count() == 0
            assert db.query(Scenario).filter(Scenario.id == sid).count() == 0
        finally:
            db.close()


class TestBulkDeleteValidation:
    """Test input validation for the bulk-delete endpoint."""

    def test_empty_list_returns_422(self):
        resp = client.post(BULK_DELETE_URL, json={"scenario_ids": []})
        assert resp.status_code == 422

    def test_over_100_items_returns_422(self):
        ids = [str(uuid.uuid4()) for _ in range(101)]
        resp = client.post(BULK_DELETE_URL, json={"scenario_ids": ids})
        assert resp.status_code == 422

    def test_exactly_100_items_succeeds(self):
        ids = [str(uuid.uuid4()) for _ in range(100)]
        resp = client.post(BULK_DELETE_URL, json={"scenario_ids": ids})
        assert resp.status_code == 204

    def test_missing_field_returns_422(self):
        resp = client.post(BULK_DELETE_URL, json={})
        assert resp.status_code == 422

    def test_invalid_uuid_returns_422(self):
        resp = client.post(BULK_DELETE_URL, json={"scenario_ids": ["not-a-uuid"]})
        assert resp.status_code == 422


class TestBulkDeleteNonExistent:
    """Test deletion of non-existent scenario IDs."""

    def test_nonexistent_ids_succeed_silently(self):
        fake_ids = [str(uuid.uuid4()), str(uuid.uuid4())]
        resp = client.post(BULK_DELETE_URL, json={"scenario_ids": fake_ids})
        assert resp.status_code == 204

    def test_partial_existing_and_nonexistent(self):
        db = SessionLocal()
        try:
            s = _make_scenario(db)
            r = _make_run(db, s.id)
            a = _make_annotation(db, r.id)
            db.commit()
            sid, rid, aid = s.id, r.id, a.id
            fake_id = str(uuid.uuid4())

            resp = client.post(
                BULK_DELETE_URL,
                json={"scenario_ids": [str(sid), fake_id]},
            )
            assert resp.status_code == 204

            # Real scenario and its children should be gone
            assert db.query(Scenario).filter(Scenario.id == sid).count() == 0
            assert db.query(SimulationRun).filter(SimulationRun.id == rid).count() == 0
            assert db.query(MapAnnotation).filter(MapAnnotation.id == aid).count() == 0
        finally:
            db.close()


class TestBulkDeleteIsolation:
    """Verify that deleting one scenario does not affect unrelated data."""

    def test_unrelated_scenario_survives(self):
        db = SessionLocal()
        try:
            s1 = _make_scenario(db, prompt_text="to delete")
            r1 = _make_run(db, s1.id)
            _make_annotation(db, r1.id)

            s2 = _make_scenario(db, prompt_text="to keep")
            r2 = _make_run(db, s2.id)
            a2 = _make_annotation(db, r2.id)
            e2 = _make_event(db, r2.id)
            db.commit()

            s1id, s2id = s1.id, s2.id
            r2id, a2id, e2id = r2.id, a2.id, e2.id

            resp = client.post(BULK_DELETE_URL, json={"scenario_ids": [str(s1id)]})
            assert resp.status_code == 204

            # s1 gone
            assert db.query(Scenario).filter(Scenario.id == s1id).count() == 0

            # s2 and its children untouched
            assert db.query(Scenario).filter(Scenario.id == s2id).count() == 1
            assert db.query(SimulationRun).filter(SimulationRun.id == r2id).count() == 1
            assert db.query(MapAnnotation).filter(MapAnnotation.id == a2id).count() == 1
            assert db.query(SimulationEvent).filter(SimulationEvent.id == e2id).count() == 1

            # Clean up s2
            client.post(BULK_DELETE_URL, json={"scenario_ids": [str(s2id)]})
        finally:
            db.close()
