"""Tests for the map_layer_extractor service."""

import uuid

import pytest

from app.models.country import Country
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.simulation import SimulationRun
from app.models.scenario import Scenario
from app.services.map_layer_extractor import extract_map_layers


@pytest.fixture
def scenario(db):
    s = Scenario(
        prompt_text="Test prompt",
        status="ready",
    )
    db.add(s)
    db.flush()
    return s


@pytest.fixture
def country(db):
    c = Country(name="India", iso_code="IN", region="South Asia")
    db.add(c)
    db.flush()
    return c


@pytest.fixture
def run(db, scenario):
    r = SimulationRun(scenario_id=scenario.id, run_number=1)
    db.add(r)
    db.flush()
    return r


class TestForcePositionExtraction:
    def test_military_deployment_creates_force_position(self, db, run, country):
        event_data = {
            "event_type": "military_deployment",
            "description": "Indian Army deploys 3rd Brigade to forward positions",
            "actors": ["IN"],
            "location": {"lat": 28.6, "lng": 77.2},
            "outcome": {"strength": 0.9},
        }

        extract_map_layers(db, run.id, 1, event_data)
        db.flush()

        positions = db.query(ForcePosition).filter(ForcePosition.run_id == run.id).all()
        assert len(positions) == 1
        pos = positions[0]
        assert pos.step_number == 1
        assert pos.country_id == country.id
        assert pos.latitude == 28.6
        assert pos.longitude == 77.2
        assert pos.strength == 0.9
        assert pos.unit_type == "army"
        assert pos.status == "deployed"

    def test_naval_event_creates_navy_force_position(self, db, run, country):
        event_data = {
            "event_type": "movement",
            "description": "Indian Navy fleet moves to the Arabian Sea",
            "actors": ["IN"],
            "location": {"lat": 15.0, "lng": 65.0},
        }

        extract_map_layers(db, run.id, 2, event_data)
        db.flush()

        positions = db.query(ForcePosition).filter(ForcePosition.run_id == run.id).all()
        assert len(positions) == 1
        assert positions[0].unit_type == "navy"

    def test_attack_event_uses_fallback_coords(self, db, run, country):
        event_data = {
            "event_type": "attack",
            "description": "Strike operation launched",
            "actors": ["IN"],
        }

        extract_map_layers(db, run.id, 3, event_data)
        db.flush()

        positions = db.query(ForcePosition).filter(ForcePosition.run_id == run.id).all()
        assert len(positions) == 1
        assert positions[0].latitude == 28.6  # India fallback coords
        assert positions[0].longitude == 77.2


class TestSupplyLineExtraction:
    def test_supply_route_creates_supply_line(self, db, run, country):
        event_data = {
            "event_type": "supply",
            "description": "Supply convoy moves along highway to forward base",
            "actors": ["IN"],
            "location": {"lat": 30.0, "lng": 78.0},
        }

        extract_map_layers(db, run.id, 1, event_data)
        db.flush()

        lines = db.query(SupplyLine).filter(SupplyLine.run_id == run.id).all()
        assert len(lines) == 1
        line = lines[0]
        assert line.from_lat == 30.0
        assert line.from_lng == 78.0
        assert line.route_type == "land"
        assert line.status == "active"

    def test_blockade_event_creates_supply_line(self, db, run, country):
        event_data = {
            "event_type": "blockade",
            "description": "Naval blockade established on shipping lanes",
            "actors": ["IN"],
            "from": {"lat": 10.0, "lng": 70.0},
            "to": {"lat": 12.0, "lng": 75.0},
        }

        extract_map_layers(db, run.id, 2, event_data)
        db.flush()

        lines = db.query(SupplyLine).filter(SupplyLine.run_id == run.id).all()
        assert len(lines) == 1
        assert lines[0].from_lat == 10.0
        assert lines[0].to_lat == 12.0
        assert lines[0].route_type == "sea"


class TestAirDefenseExtraction:
    def test_air_defense_event_creates_zone(self, db, run, country):
        event_data = {
            "event_type": "air_defense",
            "description": "S-400 air defense system activated near border",
            "actors": ["IN"],
            "location": {"lat": 27.0, "lng": 76.0},
            "radius_km": 200.0,
        }

        extract_map_layers(db, run.id, 1, event_data)
        db.flush()

        zones = db.query(AirDefenseZone).filter(AirDefenseZone.run_id == run.id).all()
        assert len(zones) == 1
        zone = zones[0]
        assert zone.center_lat == 27.0
        assert zone.center_lng == 76.0
        assert zone.radius_km == 200.0
        assert zone.system_name == "S-400"
        assert zone.status == "active"

    def test_missile_event_creates_zone(self, db, run, country):
        event_data = {
            "event_type": "escalation",
            "description": "Patriot missile battery deployed to protect capital",
            "actors": ["IN"],
            "location": {"lat": 28.6, "lng": 77.2},
        }

        extract_map_layers(db, run.id, 2, event_data)
        db.flush()

        zones = db.query(AirDefenseZone).filter(AirDefenseZone.run_id == run.id).all()
        assert len(zones) == 1
        assert zones[0].system_name == "Patriot"


class TestNoExtraction:
    def test_diplomatic_event_creates_nothing(self, db, run, country):
        event_data = {
            "event_type": "diplomatic",
            "description": "UN Security Council convenes emergency session on the crisis",
            "actors": ["IN"],
            "location": {"lat": 40.7, "lng": -74.0},
        }

        extract_map_layers(db, run.id, 1, event_data)
        db.flush()

        assert db.query(ForcePosition).filter(ForcePosition.run_id == run.id).count() == 0
        assert db.query(SupplyLine).filter(SupplyLine.run_id == run.id).count() == 0
        assert db.query(AirDefenseZone).filter(AirDefenseZone.run_id == run.id).count() == 0

    def test_unknown_country_creates_nothing(self, db, run):
        event_data = {
            "event_type": "military_deployment",
            "description": "Troops deployed to border",
            "actors": ["ZZ"],  # unknown ISO code
            "location": {"lat": 0.0, "lng": 0.0},
        }

        extract_map_layers(db, run.id, 1, event_data)
        db.flush()

        assert db.query(ForcePosition).filter(ForcePosition.run_id == run.id).count() == 0

    def test_extraction_never_raises(self, db, run, country):
        """Even with garbage data, extract_map_layers should not raise."""
        extract_map_layers(db, run.id, 1, None)  # type: ignore
        extract_map_layers(db, run.id, 1, {})
        extract_map_layers(db, run.id, 1, {"event_type": 123, "actors": "not a list"})
        # If we get here without an exception, the test passes
