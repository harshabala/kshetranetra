from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class ForcePositionOut(BaseModel):
    id: UUID
    run_id: UUID
    step_number: int
    country_id: UUID
    unit_type: str
    label: str
    latitude: float
    longitude: float
    strength: float
    status: str
    data: dict | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SupplyLineOut(BaseModel):
    id: UUID
    run_id: UUID
    step_number: int
    country_id: UUID
    from_lat: float
    from_lng: float
    to_lat: float
    to_lng: float
    label: str
    route_type: str
    status: str
    data: dict | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AirDefenseZoneOut(BaseModel):
    id: UUID
    run_id: UUID
    step_number: int
    country_id: UUID
    center_lat: float
    center_lng: float
    radius_km: float
    system_name: str
    status: str
    data: dict | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class MapLayerResponse(BaseModel):
    step_number: int
    force_positions: list[ForcePositionOut]
    supply_lines: list[SupplyLineOut]
    air_defense_zones: list[AirDefenseZoneOut]
