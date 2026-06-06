"""
Plug-in math models for simulation hardening.
All functions are pure — no DB access, no side effects.
"""
from dataclasses import dataclass
from typing import Optional
import math

@dataclass
class ForceState:
    name: str
    strength: float  # current combat effective strength (0.0–1.0 normalized)
    attrition_coeff: float  # Lanchester coefficient (0.0–1.0)

def lanchester_square_law(
    attacker: ForceState,
    defender: ForceState,
    time_steps: int = 1
) -> tuple[ForceState, ForceState]:
    """
    Lanchester's Square Law attrition over `time_steps` simulation ticks.
    dA/dt = -b * D,  dD/dt = -a * A
    Returns updated ForceState objects.
    """
    a_str = attacker.strength
    d_str = defender.strength
    for _ in range(time_steps):
        delta_a = defender.attrition_coeff * d_str
        delta_d = attacker.attrition_coeff * a_str
        a_str = max(0.0, a_str - delta_a)
        d_str = max(0.0, d_str - delta_d)
    return (
        ForceState(attacker.name, a_str, attacker.attrition_coeff),
        ForceState(defender.name, d_str, defender.attrition_coeff),
    )

def supply_consumption_rate(
    intensity: str,  # "low" | "medium" | "high"
    unit_count: int,
    days: int = 1
) -> float:
    """Returns estimated supply tons consumed."""
    rates = {"low": 5.0, "medium": 12.0, "high": 25.0}
    return rates.get(intensity, 12.0) * unit_count * days

def force_ratio(attacker_strength: float, defender_strength: float) -> float:
    """Returns attacker-to-defender force ratio. > 3.0 strongly favors attacker."""
    if defender_strength <= 0:
        return float('inf')
    return attacker_strength / defender_strength

def escalation_probability(
    current_intensity: str,
    force_ratio_val: float,
    nuclear_threshold: float = 0.1  # fraction of conventional force remaining
) -> float:
    """
    Heuristic escalation probability (0.0–1.0).
    Higher when force ratio is extreme or nuclear threshold is breached.
    """
    base = {"low": 0.05, "medium": 0.15, "high": 0.35}.get(current_intensity, 0.15)
    ratio_factor = min(1.0, abs(math.log(force_ratio_val + 0.001)) / 3.0) if force_ratio_val > 0 else 0.5
    return min(1.0, base + ratio_factor * 0.3)