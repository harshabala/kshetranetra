import math

from app.services.math_models import (
    ForceState,
    escalation_probability,
    force_ratio,
    lanchester_square_law,
    supply_consumption_rate,
)


def test_lanchester_square_law_equal_forces_symmetric_damage():
    attacker = ForceState("attacker", 0.5, 0.2)
    defender = ForceState("defender", 0.5, 0.2)

    updated_attacker, updated_defender = lanchester_square_law(attacker, defender, time_steps=1)

    assert updated_attacker.strength == 0.4
    assert updated_defender.strength == 0.4


def test_lanchester_square_law_superior_attacker_defender_zero_first():
    attacker = ForceState("attacker", 1.0, 0.5)
    defender = ForceState("defender", 0.1, 0.01)

    updated_attacker, updated_defender = lanchester_square_law(attacker, defender, time_steps=1)

    assert updated_defender.strength == 0.0
    assert updated_attacker.strength > 0.0


def test_supply_consumption_rate_high_intensity():
    result = supply_consumption_rate("high", 100, days=3)

    assert result == 7500.0


def test_force_ratio_defender_zero_and_normal_case():
    assert force_ratio(2.0, 0) == math.inf
    assert force_ratio(2.0, 1.0) == 2.0


def test_escalation_probability_high_intensity_extreme_ratio():
    result = escalation_probability("high", 100.0)

    assert result > 0.35