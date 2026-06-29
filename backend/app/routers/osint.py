from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import select, desc

from app.database import get_db
from app.models.intelligence import OSINTEvent
from app.schemas.osint import OsintEventRead

router = APIRouter(prefix="/osint", tags=["osint"])


@router.get("/events", response_model=List[OsintEventRead])
def get_osint_events(
    source_dataset: Optional[str] = Query(None, description="Filter by source dataset (e.g. opensky, aishub, firms, openmeteo, reliefweb)"),
    limit: int = Query(100, ge=1, le=1000, description="Max number of events to return"),
    db: Session = Depends(get_db),
):
    """
    Retrieve global OSINT events for map rendering.
    """
    stmt = select(OSINTEvent).order_by(desc(OSINTEvent.event_date), desc(OSINTEvent.fetched_at))
    
    if source_dataset:
        stmt = stmt.where(OSINTEvent.source_dataset == source_dataset)
        
    stmt = stmt.limit(limit)
    events = db.execute(stmt).scalars().all()
    
    return events
