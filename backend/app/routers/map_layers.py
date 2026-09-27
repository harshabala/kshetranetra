from collections import defaultdict
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.dependencies.ownership import get_owned_run
from app.models.map_layer import AirDefenseZone, ForcePosition, SupplyLine
from app.models.user import User
from app.schemas.map_layer import (
    AirDefenseZoneOut,
    ForcePositionOut,
    MapLayerResponse,
    SupplyLineOut,
)

router = APIRouter(tags=["map_layers"])


def _build_layer_responses(
    force_positions: list,
    supply_lines: list,
    air_defense_zones: list,
) -> list[MapLayerResponse]:
    steps: set[int] = set()
    fp_by_step: dict[int, list] = defaultdict(list)
    sl_by_step: dict[int, list] = defaultdict(list)
    adz_by_step: dict[int, list] = defaultdict(list)

    for fp in force_positions:
        steps.add(fp.step_number)
        fp_by_step[fp.step_number].append(ForcePositionOut.model_validate(fp))

    for sl in supply_lines:
        steps.add(sl.step_number)
        sl_by_step[sl.step_number].append(SupplyLineOut.model_validate(sl))

    for adz in air_defense_zones:
        steps.add(adz.step_number)
        adz_by_step[adz.step_number].append(AirDefenseZoneOut.model_validate(adz))

    return [
        MapLayerResponse(
            step_number=step,
            force_positions=fp_by_step.get(step, []),
            supply_lines=sl_by_step.get(step, []),
            air_defense_zones=adz_by_step.get(step, []),
        )
        for step in sorted(steps)
    ]


@router.get("/runs/{run_id}/layers", response_model=list[MapLayerResponse])
def get_run_layers(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return all map layers for a simulation run, grouped by step number."""
    get_owned_run(run_id, current_user, db)

    force_positions = (
        db.query(ForcePosition)
        .filter(ForcePosition.run_id == run_id)
        .order_by(ForcePosition.step_number)
        .all()
    )
    supply_lines = (
        db.query(SupplyLine)
        .filter(SupplyLine.run_id == run_id)
        .order_by(SupplyLine.step_number)
        .all()
    )
    air_defense_zones = (
        db.query(AirDefenseZone)
        .filter(AirDefenseZone.run_id == run_id)
        .order_by(AirDefenseZone.step_number)
        .all()
    )

    return _build_layer_responses(force_positions, supply_lines, air_defense_zones)


@router.get("/runs/{run_id}/layers/{step_number}", response_model=MapLayerResponse)
def get_run_layers_by_step(
    run_id: UUID,
    step_number: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return map layers for a specific step of a simulation run."""
    get_owned_run(run_id, current_user, db)

    force_positions = (
        db.query(ForcePosition)
        .filter(ForcePosition.run_id == run_id, ForcePosition.step_number == step_number)
        .all()
    )
    supply_lines = (
        db.query(SupplyLine)
        .filter(SupplyLine.run_id == run_id, SupplyLine.step_number == step_number)
        .all()
    )
    air_defense_zones = (
        db.query(AirDefenseZone)
        .filter(AirDefenseZone.run_id == run_id, AirDefenseZone.step_number == step_number)
        .all()
    )

    return MapLayerResponse(
        step_number=step_number,
        force_positions=[ForcePositionOut.model_validate(fp) for fp in force_positions],
        supply_lines=[SupplyLineOut.model_validate(sl) for sl in supply_lines],
        air_defense_zones=[AirDefenseZoneOut.model_validate(adz) for adz in air_defense_zones],
    )
