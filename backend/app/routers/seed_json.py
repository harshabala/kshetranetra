"""Shared JSON seed loading and identical GET-file routers.

Codex-style endpoints that only dump a seed file share the same I/O and error
behavior. Specialized routes keep their own modules and call these loaders.
"""
from __future__ import annotations

import json
import os
from collections.abc import Sequence
from typing import Any, Literal

from fastapi import APIRouter, HTTPException

_SEED_DIR = os.path.join(os.path.dirname(__file__), "..", "seed")


def package_seed_path(filename: str) -> str:
    return os.path.join(_SEED_DIR, filename)


def load_seed_or_empty(path: str | os.PathLike[str], encoding: str | None = None) -> Any:
    """Return JSON from path, or [] when the file is missing.

    JSON decode errors propagate, matching the original exists-then-open loaders.
    """
    if not os.path.exists(path):
        return []
    open_kw: dict[str, str] = {}
    if encoding is not None:
        open_kw["encoding"] = encoding
    with open(path, "r", **open_kw) as f:
        return json.load(f)


def load_seed_or_500(path: str | os.PathLike[str]) -> Any:
    """Return JSON from path, or HTTP 500 with the exception text."""
    try:
        with open(path, "r") as f:
            return json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


def load_seed_swallow(path: str | os.PathLike[str]) -> Any:
    """Return JSON from path, or [] on any read/parse failure."""
    try:
        with open(path) as f:
            return json.load(f)
    except Exception:
        return []


def load_package_seed(
    filename: str,
    *,
    missing: Literal["raise", "empty", "swallow"] = "raise",
    encoding: str | None = None,
) -> Any:
    path = package_seed_path(filename)
    if missing == "empty":
        return load_seed_or_empty(path, encoding=encoding)
    if missing == "swallow":
        return load_seed_swallow(path)
    return load_seed_or_500(path)


def load_cwd_seed(relpath: str, encoding: str | None = None) -> Any:
    """Load a seed file relative to process CWD (legacy `app/seed/...` paths)."""
    return load_seed_or_empty(relpath, encoding=encoding)


def seed_file_router(
    prefix: str,
    tags: Sequence[str],
    filename: str,
    handler_name: str,
    path: str = "",
) -> APIRouter:
    """GET a seed JSON file. Preserves OpenAPI operationId via handler_name."""
    router = APIRouter(prefix=prefix, tags=list(tags))

    async def handler():
        return load_package_seed(filename, missing="raise")

    handler.__name__ = handler_name
    handler.__qualname__ = handler_name
    router.add_api_route(
        path,
        handler,
        methods=["GET"],
        name=handler_name,
        operation_id=handler_name,
    )
    return router


# Identical GET-root dump routers previously copied as 16-line modules.
_SIMPLE_SEED_ROUTES: tuple[tuple[str, list[str], str, str], ...] = (
    ("/airfields", ["airfields"], "air_bases.json", "get_airfields"),
    ("/alliances-deep", ["alliances-deep"], "alliances_deep.json", "get_alliances_deep"),
    ("/arctic-infra", ["Arctic Infrastructure"], "arctic_infrastructure.json", "get_arctic_infra"),
    ("/asymmetric", ["Asymmetric Warfare"], "asymmetric_scenarios.json", "get_asymmetric_scenarios"),
    ("/chokepoints", ["Maritime Chokepoints"], "maritime_chokepoints.json", "get_chokepoints"),
    ("/command-control", ["Command & Control"], "command_hierarchy.json", "get_command_control"),
    ("/decision-game", ["Decision Game"], "decision_trees.json", "get_decision_trees"),
    ("/defense-budget", ["Defense Budget"], "defense_budgets.json", "get_defense_budgets"),
    ("/dew", ["Directed Energy Weapons"], "directed_energy.json", "get_dew_systems"),
    ("/ew", ["Electronic Warfare"], "electronic_warfare.json", "get_ew_systems"),
    ("/hypersonic", ["Hypersonic Weapons"], "hypersonic_assets.json", "get_hypersonic_assets"),
    ("/infrastructure", ["Global Infrastructure"], "global_infrastructure.json", "get_infrastructure"),
    ("/intel-agencies", ["Intelligence Agencies"], "intelligence_agencies.json", "get_intel_agencies"),
    ("/paramilitary", ["Paramilitary Forces"], "paramilitary_forces.json", "get_paramilitary_forces"),
    ("/pipelines", ["Energy Pipelines"], "energy_pipelines.json", "get_pipelines"),
    ("/pnt", ["PNT Resilience"], "pnt_resilience.json", "get_pnt"),
    ("/power-grids", ["Global Power Grids"], "global_power_grids.json", "get_grids"),
    ("/rare-earth", ["Rare Earth Supply Chains"], "rare_earth_supply.json", "get_rare_earth"),
    ("/recon", ["Reconnaissance"], "recon_intel.json", "get_recon_data"),
    ("/sat-comms", ["Satellite Communications"], "satellite_constellations.json", "get_sat_comms"),
    ("/satellites", ["Satellites"], "military_satellites.json", "get_satellites"),
    ("/semiconductors", ["Semiconductor Hubs"], "semiconductor_hubs.json", "get_semiconductors"),
    ("/training", ["Military Training"], "military_training.json", "get_training_programs"),
    ("/undersea-cables", ["Undersea Cables"], "undersea_cables.json", "get_cables"),
    ("/units", ["Military Units"], "military_units.json", "get_units"),
)

SEED_ROUTERS: dict[str, APIRouter] = {
    prefix: seed_file_router(prefix, tags, filename, handler_name)
    for prefix, tags, filename, handler_name in _SIMPLE_SEED_ROUTES
}
