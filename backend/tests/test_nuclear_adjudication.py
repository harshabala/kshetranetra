import pytest
from unittest.mock import MagicMock

from app.services.nuclear_adjudicator import (
    is_nuclear_choice,
    freetext_implies_nuclear_release,
    load_warhead_total,
    adjudicate_strike,
    NuclearAdjudicationResult,
)


def test_is_nuclear_choice():
    assert is_nuclear_choice("nuclear") is True
    assert is_nuclear_choice("NUCLEAR") is True
    assert is_nuclear_choice("Nuclear") is True
    assert is_nuclear_choice("cyber") is False
    assert is_nuclear_choice("") is False


def test_freetext_implies_nuclear_release():
    assert freetext_implies_nuclear_release("We will launch an icbm") is True
    assert freetext_implies_nuclear_release("deploy tactical nuke immediately") is True
    assert freetext_implies_nuclear_release("this is a strategic strike") is True
    assert freetext_implies_nuclear_release("we have WMDs") is True
    assert freetext_implies_nuclear_release("normal military action") is False
    assert freetext_implies_nuclear_release("") is False


class MockNuclearArsenal:
    def __init__(self, quantity):
        self.quantity = quantity


def test_load_warhead_total_from_db():
    mock_db = MagicMock()
    mock_query = mock_db.query.return_value
    mock_filter = mock_query.filter.return_value
    mock_filter.all.return_value = [MockNuclearArsenal(50), MockNuclearArsenal(100)]

    total = load_warhead_total(mock_db, "US")
    assert total == 150


def test_load_warhead_total_fallback(monkeypatch):
    mock_db = MagicMock()
    mock_db.query().filter().all.return_value = []

    def mock_load_json_list(filename):
        if filename == "nuclear_arsenals.json":
            return [{"country": "UK", "total_warheads": 225}]
        return []

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator._load_json_list", mock_load_json_list
    )
    total = load_warhead_total(mock_db, "UK")
    assert total == 225


def test_load_warhead_total_fallback_forces(monkeypatch):
    mock_db = MagicMock()
    mock_db.query().filter().all.return_value = []

    def mock_load_json_list(filename):
        if filename == "nuclear_forces.json":
            return [{"country": "IL", "warheads": 90}]
        return []

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator._load_json_list", mock_load_json_list
    )
    total = load_warhead_total(mock_db, "IL")
    assert total == 90


def test_load_warhead_total_empty(monkeypatch):
    mock_db = MagicMock()
    mock_db.query().filter().all.return_value = []

    def mock_load_json_list(filename):
        return []

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator._load_json_list", mock_load_json_list
    )
    total = load_warhead_total(mock_db, "XX")
    assert total == 0


def test_adjudicate_strike_escalation_10(monkeypatch):
    mock_db = MagicMock()

    def mock_load_warhead_total(db, iso):
        if iso == "US":
            return 1000
        if iso == "RU":
            return 1000
        return 0

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator.load_warhead_total", mock_load_warhead_total
    )

    res = adjudicate_strike(mock_db, attacker="US", defender="RU", escalation_level=10)
    assert res.strike_fraction == 0.35
    assert res.warheads_attacker == 1000
    assert res.warheads_defender == 1000
    assert res.mad_detected is True
    assert "mutual destruction risk" in res.summary
    assert res.estimated_casualties_millions == 80.0


def test_adjudicate_strike_escalation_9(monkeypatch):
    mock_db = MagicMock()

    def mock_load_warhead_total(db, iso):
        if iso == "FR":
            return 100
        if iso == "IN":
            return 50
        return 0

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator.load_warhead_total", mock_load_warhead_total
    )

    res = adjudicate_strike(mock_db, attacker="FR", defender="IN", escalation_level=9)
    assert res.strike_fraction == 0.18
    assert res.mad_detected is True
    # launched = 100 * 0.18 = 18
    # casualties = round(min(80.0, 18 * 0.4 + 8.0), 2) = 7.2 + 8.0 = 15.2
    assert res.estimated_casualties_millions == 15.2


def test_adjudicate_strike_escalation_8_no_mad(monkeypatch):
    mock_db = MagicMock()

    def mock_load_warhead_total(db, iso):
        if iso == "PK":
            return 50
        if iso == "XX":
            return 10  # Low defender warheads prevents mad
        return 0

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator.load_warhead_total", mock_load_warhead_total
    )

    res = adjudicate_strike(mock_db, attacker="PK", defender="XX", escalation_level=8)
    assert res.strike_fraction == 0.06
    assert res.mad_detected is False
    assert "limited nuclear strike" in res.summary
    # launched = 50 * 0.06 = 3
    # casualties = round(min(80.0, 3 * 0.4 + 1.5), 2) = 1.2 + 1.5 = 2.7
    assert res.estimated_casualties_millions == 2.7


def test_adjudicate_strike_small_arsenal_attacker(monkeypatch):
    mock_db = MagicMock()

    def mock_load_warhead_total(db, iso):
        if iso == "NK":
            return 5  # very small
        if iso == "US":
            return 1000
        return 0

    monkeypatch.setattr(
        "app.services.nuclear_adjudicator.load_warhead_total", mock_load_warhead_total
    )

    res = adjudicate_strike(mock_db, attacker="NK", defender="US", escalation_level=9)
    assert res.strike_fraction == 0.18
    # launched = max(1, int(5 * 0.18)) = max(1, 0) = 1
    # retaliation_likely = 1000 >= 20 and 9 >= 8 -> True
    # mad_detected = True and launched >= 5 -> False (launched=1)
    assert res.mad_detected is False
