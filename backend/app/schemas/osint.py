from datetime import date, datetime
from typing import Any, Dict, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class OsintEventBase(BaseModel):
    event_id_external: Optional[str] = None
    event_date: date
    event_type: str
    source_dataset: str
    country: Optional[str] = None
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = None
    source_url: Optional[str] = None
    raw_data: Optional[Dict[str, Any]] = None


class OsintEventCreate(OsintEventBase):
    pass


class OsintEventRead(OsintEventBase):
    id: UUID
    fetched_at: datetime

    model_config = ConfigDict(from_attributes=True)
