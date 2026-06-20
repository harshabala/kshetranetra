from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.drawing import MapDrawing
from app.models.simulation import SimulationRun
from app.schemas.drawing import DrawingCreate, DrawingResponse

router = APIRouter(tags=["drawings"])

VALID_DRAWING_TYPES = {"polygon", "polyline", "rectangle", "circle"}


@router.get("/runs/{run_id}/drawings", response_model=list[DrawingResponse])
def list_drawings(run_id: UUID, db: Session = Depends(get_db)):
    """List all drawings for a simulation run."""
    drawings = (
        db.query(MapDrawing)
        .filter(MapDrawing.run_id == run_id)
        .order_by(MapDrawing.created_at)
        .all()
    )
    return drawings


@router.post(
    "/runs/{run_id}/drawings",
    response_model=DrawingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_drawing(run_id: UUID, body: DrawingCreate, db: Session = Depends(get_db)):
    """Create a new map drawing tied to a simulation run."""
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    if body.drawing_type not in VALID_DRAWING_TYPES:
        raise HTTPException(
            status_code=422,
            detail=f"Invalid drawing_type. Must be one of: {', '.join(sorted(VALID_DRAWING_TYPES))}",
        )

    drawing = MapDrawing(
        run_id=run_id,
        drawing_type=body.drawing_type,
        coordinates=body.coordinates,
        label=body.label,
        color=body.color,
        stroke_width=body.stroke_width,
        fill_opacity=body.fill_opacity,
        step_number=body.step_number,
    )
    db.add(drawing)
    db.commit()
    db.refresh(drawing)
    return drawing


@router.delete("/drawings/{drawing_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_drawing(drawing_id: UUID, db: Session = Depends(get_db)):
    """Delete a map drawing."""
    drawing = db.get(MapDrawing, drawing_id)
    if not drawing:
        raise HTTPException(status_code=404, detail="Drawing not found")

    db.delete(drawing)
    db.commit()
