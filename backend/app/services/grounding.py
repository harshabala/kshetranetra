"""Grounding checks for game-master scenes (North Star workstream 3).

A scene is only shown to the player after it passes these checks against the
Codex seed data and the previous turn:

* units    - every named unit or force exists for the side it is attributed to;
* geography - map highlights fall inside the scenario theatre and agree with
  any place name they carry;
* numbers  - losses are a cumulative ledger, never exceed the seed inventory,
  never silently reverse, and readiness swings have a stated cause;
* escalation - level changes follow the scenario ladder (or the default
  one-to-two-rung rule) and nuclear choices respect the nuclear threshold.

The checks are deterministic and offline. They do not call a model and they
add no capability figures of their own: every quantity comes from seed files.

Conventions the game master is told to follow (see ``resolve_turn.md``):
``forces_status[side].losses`` is a cumulative running list; ``notable`` is
where a reinforcement or other readiness cause is stated.
"""

from __future__ import annotations

import json
import math
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any

from app.schemas.wargame import Scene
from app.services.escalation_engine import (
    EscalationMovementError,
    allowed_domains_for_level,
    ladder_for_scenario,
    nuclear_threshold_for,
    validate_ladder_movement,
)
from app.services.map_layer_extractor import COUNTRY_COORDS
from app.services.wargame_context import (
    THEATER_COORDS,
    coords_are_valid,
    resolve_theater_center,
)

SEED_DIR = Path(__file__).resolve().parent.parent / "seed"

# Violation categories (also the four kinds the grounding test set plants).
UNITS = "units"
GEOGRAPHY = "geography"
NUMBERS = "numbers"
ESCALATION = "escalation"

THEATER_RADIUS_KM = 1200.0
PLACE_NAME_TOLERANCE_KM = 400.0
MAX_READINESS_SWING = 0.15
MAX_LEGACY_ESCALATION_STEP = 2
LEGACY_NUCLEAR_CHOICE_LEVEL = 8
LEGACY_LADDER_TOP = 10

_REINFORCEMENT_WORDS = (
    "reinforc", "replen", "resuppl", "reconstitut", "replac", "restor",
    "surge", "mobili", "recall", "generat", "delivered", "deliveries",
)
_CAUSE_WORDS = _REINFORCEMENT_WORDS + (
    "alert", "deploy", "stand-down", "stand down", "stood down", "withdraw",
    "ceasefire", "cease-fire", "strike", "struck", "damage", "attrition",
    "casualt", "degrad", "jamm", "sabotage", "outage", "disrupt", "cyber",
    "rotat", "exercise", "evacuat", "de-escalat",
)
_LOSS_VERBS = (
    "lost", "loses", "destroyed", "downed", "shot down", "knocked out", "sunk",
    "sank", "written off",
)
_GRAVE_TRIGGER_WORDS = (
    "nuclear", "wmd", "decapitat", "existential", "detonat", "warhead", "atomic",
)
_NUMBER_WORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
    "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
}
_HULL_PREFIXES = ("ins", "pns", "uss", "hms", "plan", "rfs", "pla")
_STOP_ALIASES = frozenset({
    "type", "special", "main", "light", "heavy", "mk", "national", "para", "the",
    # ordinary words / place names that happen to head a seed platform name
    "extra", "india", "french", "royal", "dark", "delta", "alpha", "iron", "sky",
    "son", "los", "lah", "hal", "sat", "seal", "tow", "arrow", "hermes", "dolphin",
    "horizon", "protector", "warrior", "wasp", "ivan", "maya", "mamba", "cobra",
    "mastiff", "admiral", "voyager", "merlin", "kilo", "delhi", "america", "charles",
    "atmos", "orion", "delta", "dakar", "vanguard", "lynx", "griffon", "cougar",
})
# (text pattern, force file, count field that must be > 0 for the side).
_CATEGORY_RULES: tuple[tuple[str, str, str], ...] = (
    (r"\baircraft carriers?\b|\bcarrier (?:strike )?groups?\b|\bcarriers?\b", "naval", "aircraft_carriers"),
    (r"\bdestroyers?\b", "naval", "destroyers"),
    (r"\bfrigates?\b", "naval", "frigates"),
    (r"\bcorvettes?\b", "naval", "corvettes"),
    (r"\bamphibious\b", "naval", "amphibious"),
    (r"\bbombers?\b", "air", "bombers"),
)
# Adjectives and service names used to attribute a sentence to one side.
_SIDE_CUES: dict[str, tuple[str, ...]] = {
    "IND": ("india", "indian", "iaf"),
    "PAK": ("pakistan", "pakistani", "paf"),
    "CHN": ("china", "chinese", "pla"),
    "USA": ("united states", "american", "usaf"),
    "RUS": ("russia", "russian"),
    "TWN": ("taiwan", "taiwanese"),
    "ISR": ("israel", "israeli", "idf"),
    "IRN": ("iran", "iranian"),
}

_FORCE_FILES = {
    "air": "air_forces.json",
    "naval": "naval_forces.json",
    "army": "army_forces.json",
}
_COUNTRY_KEYED_FILES = (
    ("missiles_database.json", "country"),
    ("military_units.json", "country"),
    ("submarine_fleet.json", "country"),
    ("special_forces.json", "country"),
    ("air_defense_systems.json", "country"),
)


@dataclass(frozen=True)
class Violation:
    """One failed grounding check, phrased so a model can fix it on retry."""

    category: str
    code: str
    message: str

    def __str__(self) -> str:
        return f"[{self.category}/{self.code}] {self.message}"


@dataclass(frozen=True)
class GroundingContext:
    scenario_config: dict
    world_state: dict = field(default_factory=dict)
    player_side: str = ""
    prior_scene: dict | None = None


# ---------------------------------------------------------------------------
# Seed catalog
# ---------------------------------------------------------------------------


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", str(text).lower().replace("‑", "-")).strip()


def _load_json(filename: str) -> list[dict]:
    path = SEED_DIR / filename
    if not path.exists():
        return []
    with open(path, encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, list) else [data]


def _aliases(name: str) -> set[str]:
    """Short forms a model plausibly uses for a seed platform name."""
    base = _norm(name)
    out = {base}
    paren = re.findall(r"\(([^)]+)\)", base)
    stripped = re.sub(r"\s*\([^)]*\)", "", base).strip()
    out.add(stripped)
    out.update(p.strip() for p in paren)
    for form in {stripped, *(p.strip() for p in paren)}:
        tokens = form.split()
        if not tokens:
            continue
        first = tokens[0].split("/")[0]
        if tokens[0] in _HULL_PREFIXES and len(tokens) > 1:
            out.add(f"{tokens[0]} {tokens[1].split('/')[0]}")
        elif tokens[0] == "type" and len(tokens) > 1:
            out.add(f"type {tokens[1].split('/')[0]}")
        else:
            out.add(first)
            if len(tokens) > 1:
                out.add(f"{first} {tokens[1].split('/')[0]}")
        for alias in list(out):
            alias = re.sub(r"-class\b.*$", "", alias)
            if alias:
                out.add(alias)
    return {
        a.strip(" -") for a in out
        if len(a.strip(" -")) >= 3 and a.strip(" -") not in _STOP_ALIASES
    }


class GroundingCatalog:
    """Platform ownership and inventory derived only from seed files."""

    def __init__(self) -> None:
        # alias -> {iso}; inventory[iso][alias] -> max quantity (None = unknown)
        self.owners: dict[str, set[str]] = {}
        self.inventory: dict[str, dict[str, int | None]] = {}
        self.force_counts: dict[str, dict[str, dict[str, Any]]] = {}
        self.places: dict[str, tuple[float, float]] = {}
        self.bases: dict[str, list[tuple[float, float]]] = {}
        self.flashpoints: list[dict] = []
        self._build()
        self._pattern = re.compile(
            r"(?<![a-z0-9])(" + "|".join(
                re.escape(a) for a in sorted(self.owners, key=len, reverse=True)
            ) + r")(?![a-z0-9])"
        )

    def _register(self, iso: str, name: str, quantity: int | None) -> None:
        iso = iso.upper()
        for alias in _aliases(name):
            self.owners.setdefault(alias, set()).add(iso)
            slot = self.inventory.setdefault(iso, {})
            if quantity is not None and alias == _norm(name):
                slot[alias] = max(quantity, slot.get(alias) or 0)
            else:
                slot.setdefault(alias, None)

    def _build(self) -> None:
        for branch, filename in _FORCE_FILES.items():
            for record in _load_json(filename):
                iso = str(record.get("country_code", "")).upper()
                if not iso:
                    continue
                self.force_counts.setdefault(iso, {})[branch] = record
                for value in record.values():
                    if not (isinstance(value, list) and value and isinstance(value[0], dict)):
                        continue
                    for item in value:
                        name = item.get("name") or item.get("class")
                        if not name:
                            continue
                        quantity = item.get("quantity")
                        if quantity is None and re.match(r"^(ins|pns|uss|hms|plan)\b", _norm(name)):
                            quantity = 1
                        self._register(iso, str(name), quantity if isinstance(quantity, int) else None)
        for filename, key in _COUNTRY_KEYED_FILES:
            for item in _load_json(filename):
                iso = str(item.get(key, "")).upper()
                if iso and item.get("name"):
                    self._register(iso, str(item["name"]), None)
        for item in _load_json("military_bases_global.json"):
            iso = str(item.get("country_code", "")).upper()
            if item.get("lat") is None:
                continue
            point = (float(item["lat"]), float(item["lng"]))
            self.bases.setdefault(iso, []).append(point)
            self.places[_norm(re.sub(r"\s*\([^)]*\)", "", item["name"]))] = point
        self.flashpoints = [f for f in _load_json("flashpoint_briefings.json") if f.get("lat") is not None]
        for fp in self.flashpoints:
            self.places[_norm(re.sub(r"\s*\([^)]*\)", "", fp["name"]))] = (float(fp["lat"]), float(fp["lng"]))
        for key, point in THEATER_COORDS.items():
            if len(key) >= 4:  # skip bare "loc"-style aliases that match too loosely
                self.places.setdefault(key.replace("_", " "), point)
        self.places["line of control"] = THEATER_COORDS["loc"]

    def find_platforms(self, text: str) -> list[tuple[str, int, int]]:
        """Return (alias, start, end) for every known platform in ``text``."""
        lowered = _norm(text)
        return [(m.group(1), m.start(1), m.end(1)) for m in self._pattern.finditer(lowered)]

    def resolve_designator(self, token: str) -> str | None:
        """Map a designator like ``mig-29`` to a registered alias, if any."""
        for candidate in (token, token[:-1] if token.endswith("s") else token):
            if candidate in self.owners:
                return candidate
            for alias in self.owners:
                if len(alias) > len(candidate) and alias.startswith(candidate) \
                        and not alias[len(candidate)].isdigit():
                    return alias
        return None


@lru_cache(maxsize=1)
def get_catalog() -> GroundingCatalog:
    return GroundingCatalog()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _haversine_km(a: tuple[float, float], b: tuple[float, float]) -> float:
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 6371.0 * 2 * math.asin(min(1.0, math.sqrt(h)))


def _scenario_sides(scenario_config: dict) -> dict[str, str]:
    sides: dict[str, str] = {}
    for country in scenario_config.get("countries", []) or []:
        if isinstance(country, dict) and country.get("iso_code"):
            sides[str(country["iso_code"]).upper()] = str(country.get("name") or country["iso_code"])
    return sides


def _third_party_isos(scenario_config: dict) -> set[str]:
    found: set[str] = set()
    for item in scenario_config.get("implied_alliances", []) or []:
        for token in re.findall(r"\b[A-Z]{3}\b", str(item)):
            found.add(token)
    return found


def _parse_loss(entry: str) -> tuple[int, str]:
    text = _norm(entry)
    match = re.match(r"^(\d+)\s*(?:x|×)?\s*(.+)$", text)
    if match:
        return int(match.group(1)), match.group(2)
    return 1, text


def _loss_key(noun: str, catalog: GroundingCatalog) -> str:
    """Stable key for a loss noun: its first known platform, else cleaned text."""
    hits = catalog.find_platforms(noun)
    if hits:
        alias = hits[0][0]
        tokens = alias.split()
        if tokens[0] in _HULL_PREFIXES or tokens[0] == "type":
            return " ".join(tokens[:2])
        return tokens[0].split("/")[0].rstrip("s") if len(tokens[0]) > 4 else tokens[0]
    cleaned = re.sub(r"\b(destroyed|lost|damaged|downed|shot down|sunk)\b", "", noun)
    cleaned = re.sub(r"[^a-z0-9 -]", "", cleaned).strip()
    return re.sub(r"s\b", "", cleaned)


def _ledger(losses: list[str], catalog: GroundingCatalog) -> dict[str, int]:
    out: dict[str, int] = {}
    for entry in losses:
        count, noun = _parse_loss(entry)
        key = _loss_key(noun, catalog)
        out[key] = out.get(key, 0) + count
    return out


def _sentences(text: str) -> list[str]:
    return [s for s in re.split(r"(?<=[.!?])\s+|\n+", text) if s.strip()]


def _side_cue_hits(sentence: str, sides: dict[str, str]) -> set[str]:
    lowered = _norm(sentence)
    hit: set[str] = set()
    for iso, name in sides.items():
        cues = {iso.lower(), _norm(name), *_SIDE_CUES.get(iso, ())}
        if any(re.search(rf"(?<![a-z0-9]){re.escape(c)}(?![a-z0-9])", lowered) for c in cues if c):
            hit.add(iso)
    return hit


def _has_any(text: str, words: tuple[str, ...]) -> bool:
    lowered = _norm(text)
    return any(w in lowered for w in words)


# ---------------------------------------------------------------------------
# Checks
# ---------------------------------------------------------------------------


def _check_units(scene: Scene, ctx: GroundingContext, catalog: GroundingCatalog) -> list[Violation]:
    out: list[Violation] = []
    sides = _scenario_sides(ctx.scenario_config)
    allowed_sides = set(sides) | _third_party_isos(ctx.scenario_config)
    for iso, status in scene.forces_status.items():
        side = iso.upper()
        if allowed_sides and side not in allowed_sides:
            out.append(Violation(UNITS, "unknown_side",
                                 f"forces_status names side {iso}, which is not part of this scenario."))
            continue
        texts = [("losses", entry) for entry in status.losses] + [("notable", status.notable)]
        for where, text in texts:
            out.extend(_check_text_for_side(text, side, f"forces_status.{iso}.{where}", catalog))
    for sentence in _sentences(scene.situation):
        out.extend(_check_narrative_attribution(sentence, sides, catalog))
    return out


def _check_narrative_attribution(
    sentence: str, sides: dict[str, str], catalog: GroundingCatalog
) -> list[Violation]:
    """Flag only explicit possessive/adjective attribution, e.g. "Pakistani INS Vikrant".

    A bare mention ("a BrahMos lands in Pakistan") says where something fell,
    not who owns it, so it is never flagged.
    """
    out: list[Violation] = []
    lowered = _norm(sentence)
    for alias, start, _end in catalog.find_platforms(sentence):
        before = lowered[:start]
        for iso, name in sides.items():
            cues = {iso.lower(), _norm(name), *_SIDE_CUES.get(iso, ())}
            cue_re = "|".join(re.escape(c) for c in sorted(cues, key=len, reverse=True) if c)
            if re.search(rf"(?<![a-z0-9])(?:{cue_re})(?:'s)?\s+(?:[a-z0-9-]+\s+){{0,2}}$", before):
                if iso not in catalog.owners[alias]:
                    out.append(Violation(
                        UNITS, "unit_wrong_side",
                        f"situation attributes '{alias}' to {iso}, but the Codex lists it only for "
                        f"{', '.join(sorted(catalog.owners[alias]))}.",
                    ))
                break
    return out


def _check_text_for_side(
    text: str,
    side: str,
    where: str,
    catalog: GroundingCatalog,
    *,
    designators: bool = True,
) -> list[Violation]:
    out: list[Violation] = []
    lowered = _norm(text)
    seen: set[str] = set()
    covered: list[tuple[int, int]] = []
    for alias, start, end in catalog.find_platforms(text):
        covered.append((start, end))
        owners = catalog.owners[alias]
        if side not in owners and alias not in seen:
            seen.add(alias)
            out.append(Violation(
                UNITS, "unit_wrong_side",
                f"{where} attributes '{alias}' to {side}, but the Codex lists it only for "
                f"{', '.join(sorted(owners))}.",
            ))
    if designators:
        for match in re.finditer(r"(?<![a-z0-9])([a-z]{1,4}-?\d{1,4}[a-z]*)(?![a-z0-9])", lowered):
            token = match.group(1)
            if any(s <= match.start() < e for s, e in covered):
                continue
            alias = catalog.resolve_designator(token)
            if alias is None:
                if token not in seen:
                    seen.add(token)
                    out.append(Violation(
                        UNITS, "unit_unknown",
                        f"{where} names '{token}', which is not in the Codex for any side.",
                    ))
            elif side not in catalog.owners[alias] and token not in seen:
                seen.add(token)
                out.append(Violation(
                    UNITS, "unit_wrong_side",
                    f"{where} attributes '{token}' to {side}, but the Codex lists it only for "
                    f"{', '.join(sorted(catalog.owners[alias]))}.",
                ))
        for match in re.finditer(r"\b(?:ins|pns|uss|hms|plan)\s+[a-z][a-z-]+", lowered):
            hull = match.group(0)
            if hull not in catalog.owners and hull not in seen:
                seen.add(hull)
                out.append(Violation(UNITS, "unit_unknown",
                                     f"{where} names vessel '{hull}', which is not in the Codex."))
    force_rec = catalog.force_counts.get(side, {})
    for pattern, branch, field_name in _CATEGORY_RULES:
        if re.search(pattern, lowered):
            record = force_rec.get(branch)
            if record is not None and record.get(field_name) is not None:
                value = record[field_name]
                count = len(value) if isinstance(value, list) else value
                if count == 0:
                    out.append(Violation(
                        UNITS, "force_not_in_inventory",
                        f"{where} mentions {field_name.replace('_', ' ')} for {side}; "
                        f"the Codex lists none.",
                    ))
    return out


def _anchors(ctx: GroundingContext, catalog: GroundingCatalog) -> list[tuple[float, float]]:
    config = ctx.scenario_config
    points: list[tuple[float, float]] = [resolve_theater_center(config, ctx.world_state)]
    # Third parties named only as observers do not widen the theatre.
    theaters = (config.get("geographic_scope") or {}).get("primary_theaters", []) or []
    for theater in theaters:
        key = re.sub(r"[^a-z0-9]+", "_", str(theater).lower()).strip("_")
        for alias, point in THEATER_COORDS.items():
            if alias in key or key in alias:
                points.append(point)
    isos = set(_scenario_sides(config))
    for fp in catalog.flashpoints:
        if isos & {str(p).upper() for p in fp.get("parties_involved", [])}:
            points.append((float(fp["lat"]), float(fp["lng"])))
    for iso in isos:
        if iso in COUNTRY_COORDS:
            points.append(COUNTRY_COORDS[iso])
        points.extend(catalog.bases.get(iso, []))
    return points


def _check_geography(scene: Scene, ctx: GroundingContext, catalog: GroundingCatalog) -> list[Violation]:
    out: list[Violation] = []
    anchors = _anchors(ctx, catalog)
    for index, highlight in enumerate(scene.map.highlights):
        where = f"map.highlights[{index}] ('{highlight.region}')"
        coords = list(highlight.coords)
        if not coords_are_valid(coords):
            out.append(Violation(GEOGRAPHY, "coords_invalid",
                                 f"{where} has unusable coordinates {coords}; give real [lat, lng]."))
            continue
        point = (float(coords[0]), float(coords[1]))
        nearest = min(_haversine_km(point, a) for a in anchors)
        if nearest > THEATER_RADIUS_KM:
            out.append(Violation(
                GEOGRAPHY, "outside_theater",
                f"{where} at {list(point)} is {nearest:.0f} km from the nearest scenario "
                f"theatre, base or flashpoint (limit {THEATER_RADIUS_KM:.0f} km).",
            ))
            continue
        label_text = _norm(f"{highlight.region} {highlight.label}")
        for name, place in catalog.places.items():
            if re.search(rf"(?<![a-z0-9]){re.escape(name)}(?![a-z0-9])", label_text):
                distance = _haversine_km(point, place)
                if distance > PLACE_NAME_TOLERANCE_KM:
                    out.append(Violation(
                        GEOGRAPHY, "place_name_mismatch",
                        f"{where} names '{name}' (Codex position {list(place)}) but its "
                        f"coordinates are {distance:.0f} km away.",
                    ))
                break
    return out


def _new_losses(prior: dict[str, int], current: dict[str, int]) -> dict[str, int]:
    return {k: v - prior.get(k, 0) for k, v in current.items() if v - prior.get(k, 0) > 0}


def _check_numbers(scene: Scene, ctx: GroundingContext, catalog: GroundingCatalog) -> list[Violation]:
    out: list[Violation] = []
    prior_status = (ctx.prior_scene or {}).get("forces_status") or {}
    sides = _scenario_sides(ctx.scenario_config)

    if ctx.prior_scene is None:
        missing = [s for s in sides if s not in {k.upper() for k in scene.forces_status}]
        for side in missing:
            out.append(Violation(NUMBERS, "side_missing", f"forces_status omits scenario side {side}."))
    all_new: dict[str, int] = {}
    for iso, status in scene.forces_status.items():
        side = iso.upper()
        current = _ledger(status.losses, catalog)
        # inventory ceiling from seed quantities
        for alias, quantity in catalog.inventory.get(side, {}).items():
            if quantity is None:
                continue
            key = _loss_key(alias, catalog)
            if current.get(key, 0) > quantity:
                out.append(Violation(
                    NUMBERS, "loss_exceeds_inventory",
                    f"{iso} reports {current[key]} {key} lost; the Codex inventory is {quantity}.",
                ))
        if iso not in prior_status and side not in {k.upper() for k in prior_status}:
            continue
        prior = prior_status.get(iso) or prior_status.get(side) or {}
        prior_ledger = _ledger(list(prior.get("losses", [])), catalog)
        new = _new_losses(prior_ledger, current)
        for key, count in new.items():
            all_new[key] = all_new.get(key, 0) + count
        explained_restore = _has_any(status.notable, _REINFORCEMENT_WORDS)
        for key, count in prior_ledger.items():
            if current.get(key, 0) < count and not explained_restore:
                out.append(Violation(
                    NUMBERS, "loss_reversed",
                    f"{iso} previously lost {count} {key}; this turn lists {current.get(key, 0)}. "
                    "Losses are cumulative and units are not restored without a stated reinforcement.",
                ))
        prior_ready = float(prior.get("readiness", status.readiness))
        delta = status.readiness - prior_ready
        if abs(delta) > MAX_READINESS_SWING + 1e-9:
            has_new_loss = bool(new)
            explained = _has_any(status.notable, _CAUSE_WORDS) or (delta < 0 and has_new_loss)
            if not explained:
                out.append(Violation(
                    NUMBERS, "readiness_unexplained",
                    f"{iso} readiness moved {prior_ready:.2f} -> {status.readiness:.2f} "
                    f"(more than {MAX_READINESS_SWING}) with no stated cause in notable or losses.",
                ))
        elif delta > 0.05 and new and not _has_any(status.notable, _REINFORCEMENT_WORDS):
            out.append(Violation(
                NUMBERS, "readiness_up_after_losses",
                f"{iso} readiness rose {prior_ready:.2f} -> {status.readiness:.2f} in a turn with new "
                f"losses ({', '.join(new)}) and no stated reinforcement.",
            ))
    if ctx.prior_scene is not None:
        present = {k.upper() for k in scene.forces_status}
        for iso in prior_status:
            if iso.upper() not in present:
                out.append(Violation(NUMBERS, "side_missing",
                                     f"forces_status dropped {iso}, which was present last turn."))
    out.extend(_check_loss_narrative(scene, all_new, catalog))
    return out


def _check_loss_narrative(scene: Scene, new_losses: dict[str, int], catalog: GroundingCatalog) -> list[Violation]:
    """Counts claimed in the narrative must match the ledger delta."""
    out: list[Violation] = []
    for sentence in _sentences(scene.situation):
        lowered = _norm(sentence)
        if not any(verb in lowered for verb in _LOSS_VERBS):
            continue
        for alias, start, _end in catalog.find_platforms(sentence):
            before = lowered[:start]
            match = re.search(r"(\d+|" + "|".join(_NUMBER_WORDS) + r")\s+(?:[a-z-]+\s+){0,2}$", before)
            if not match:
                continue
            raw = match.group(1)
            claimed = int(raw) if raw.isdigit() else _NUMBER_WORDS[raw]
            key = _loss_key(alias, catalog)
            recorded = new_losses.get(key)
            if recorded is None:
                out.append(Violation(
                    NUMBERS, "loss_unrecorded",
                    f"The narrative says {claimed} {key} lost but forces_status.losses records no new {key} loss.",
                ))
            elif recorded != claimed:
                out.append(Violation(
                    NUMBERS, "loss_count_mismatch",
                    f"The narrative says {claimed} {key} lost but forces_status.losses adds {recorded}.",
                ))
            break
    return out


def _nuclear_start(config: dict) -> bool:
    blob = f"{config.get('conflict_type', '')} {config.get('scenario_type', '')}".lower()
    return "nuclear" in blob or int(config.get("opening_escalation") or 0) >= LEGACY_NUCLEAR_CHOICE_LEVEL


def _check_escalation(scene: Scene, ctx: GroundingContext, catalog: GroundingCatalog) -> list[Violation]:
    out: list[Violation] = []
    config = ctx.scenario_config
    ladder = ladder_for_scenario(config)
    authored = bool(config.get("escalation_overlay") or config.get("escalation_ladder"))
    level = scene.escalation_level

    if ctx.prior_scene is None:
        opening = config.get("opening_escalation")
        if isinstance(opening, int) and abs(level - opening) > 1:
            out.append(Violation(
                ESCALATION, "opening_level",
                f"Opening escalation_level {level} is more than 1 from the scenario's {opening}.",
            ))
    else:
        previous = int(ctx.prior_scene.get("escalation_level", level))
        if authored:
            try:
                validate_ladder_movement(previous, level, ladder)
            except EscalationMovementError as exc:
                out.append(Violation(ESCALATION, "illegal_transition", str(exc)))
        else:
            step = level - previous
            if abs(step) > MAX_LEGACY_ESCALATION_STEP:
                out.append(Violation(
                    ESCALATION, "step_too_large",
                    f"escalation_level moved {previous} -> {level}; the ladder allows at most "
                    f"{MAX_LEGACY_ESCALATION_STEP} rungs per turn.",
                ))
            if previous < LEGACY_LADDER_TOP <= level and not _has_any(scene.situation, _GRAVE_TRIGGER_WORDS):
                out.append(Violation(
                    ESCALATION, "unjustified_top_rung",
                    "Crossing to level 10 needs a stated grave trigger (nuclear/WMD use, decapitation, "
                    "existential threat) in the situation.",
                ))
    if not authored and level > LEGACY_LADDER_TOP:
        out.append(Violation(ESCALATION, "level_out_of_range",
                             f"escalation_level {level} is above the 1-{LEGACY_LADDER_TOP} ladder."))

    threshold = nuclear_threshold_for(ladder) if authored else LEGACY_NUCLEAR_CHOICE_LEVEL
    if level < threshold and not _nuclear_start(config):
        for choice in scene.choices:
            if str(choice.domain).lower() == "nuclear":
                out.append(Violation(
                    ESCALATION, "nuclear_choice_too_early",
                    f"Choice {choice.id} is a nuclear option at level {level}; nuclear choices unlock at {threshold}.",
                ))
    if authored:
        allowed = allowed_domains_for_level(level, ladder)
        if allowed is not None:
            for domain in scene.active_domains:
                if str(domain).lower() not in allowed:
                    out.append(Violation(
                        ESCALATION, "domain_not_allowed_at_rung",
                        f"Domain '{domain}' is not allowed at rung {level}.",
                    ))
    if scene.outcome == "catastrophe" and level < 9:
        out.append(Violation(
            ESCALATION, "catastrophe_without_escalation",
            f"outcome 'catastrophe' at escalation_level {level}; it requires the strategic brink (9+).",
        ))
    return out


def check_scene_grounding(scene: Scene, ctx: GroundingContext) -> list[Violation]:
    """Return every grounding violation in ``scene`` (empty list = grounded)."""
    catalog = get_catalog()
    violations: list[Violation] = []
    violations.extend(_check_units(scene, ctx, catalog))
    violations.extend(_check_geography(scene, ctx, catalog))
    violations.extend(_check_numbers(scene, ctx, catalog))
    violations.extend(_check_escalation(scene, ctx, catalog))
    return violations


def format_violations_for_repair(violations: list[Violation]) -> str:
    return "\n".join(f"- {v}" for v in violations)
