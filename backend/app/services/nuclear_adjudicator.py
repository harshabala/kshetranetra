"""Structured nuclear strike adjudication using seed arsenal data."""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.models.nuclear_arsenal import NuclearArsenal
from app.services.wargame_context import _find_by_country, _load_json_list


@dataclass(frozen=True)
class NuclearAdjudicationResult:
    attacker: str
    defender: str
    warheads_attacker: int
    warheads_defender: int
    strike_fraction: float
    estimated_casualties_millions: float
    mad_detected: bool
    summary: str


NUCLEAR_CHOICE_MIN_ESCALATION = 7


def nuclear_gate_reached(escalation_level: int, *, threshold: int = NUCLEAR_CHOICE_MIN_ESCALATION) -> bool:
    """Return whether a data-supplied escalation ladder permits nuclear options."""
    return escalation_level >= threshold


def is_nuclear_choice(domain: str) -> bool:
    return str(domain).lower() == "nuclear"


_NUCLEAR_FREETEXT_KEYWORDS = (
    "nuclear",
    "warhead",
    "icbm",
    "slbm",
    "tactical nuke",
    "strategic strike",
    "launch missile",
    "atomic",
    "wmd",
)


def freetext_implies_nuclear_release(freetext: str) -> bool:
    """Heuristic: player free-text order references nuclear/WMD release."""
    lowered = freetext.lower()
    return any(keyword in lowered for keyword in _NUCLEAR_FREETEXT_KEYWORDS)


def load_warhead_total(db: Session, iso: str) -> int:
    iso = iso.upper()
    rows = (
        db.query(NuclearArsenal)
        .filter(NuclearArsenal.country_iso == iso)
        .all()
    )
    if rows:
        return int(sum(row.quantity or 0 for row in rows))

    seed = _find_by_country(_load_json_list("nuclear_arsenals.json"), iso, "country")
    if seed:
        return int(seed.get("total_warheads") or 0)
    seed = _find_by_country(_load_json_list("nuclear_forces.json"), iso, "country")
    if seed:
        return int(seed.get("total_warheads") or seed.get("warheads") or 0)
    return 0


def adjudicate_strike(
    db: Session,
    *,
    attacker: str,
    defender: str,
    escalation_level: int,
) -> NuclearAdjudicationResult:
    """Estimate counterforce/countervalue effects from arsenal sizes and escalation."""
    attacker = attacker.upper()
    defender = defender.upper()
    attacker_heads = max(load_warhead_total(db, attacker), 1)
    defender_heads = max(load_warhead_total(db, defender), 1)

    if escalation_level >= 10:
        strike_fraction = 0.35
    elif escalation_level >= 9:
        strike_fraction = 0.18
    else:
        strike_fraction = 0.06

    launched = max(1, int(attacker_heads * strike_fraction))
    retaliation_likely = defender_heads >= 20 and escalation_level >= 8
    mad_detected = retaliation_likely and launched >= 5

    # Rough countervalue proxy: scale with warheads used and population theater weight.
    casualties = round(min(80.0, launched * 0.4 + (8.0 if mad_detected else 1.5)), 2)

    if mad_detected:
        summary = (
            f"{attacker} launches ~{launched} warheads against {defender}. "
            f"Second-strike indicators trigger — mutual destruction risk (MAD)."
        )
    else:
        summary = (
            f"{attacker} conducts a limited nuclear strike (~{launched} warheads) "
            f"against {defender} military targets. Escalation now strategic."
        )

    return NuclearAdjudicationResult(
        attacker=attacker,
        defender=defender,
        warheads_attacker=attacker_heads,
        warheads_defender=defender_heads,
        strike_fraction=strike_fraction,
        estimated_casualties_millions=casualties,
        mad_detected=mad_detected,
        summary=summary,
    )
