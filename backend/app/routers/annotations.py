from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.annotation import MapAnnotation
from app.models.simulation import SimulationRun
from app.schemas.annotation import AnnotationCreate, AnnotationResponse
from app.services.changelog import record_change

router = APIRouter(tags=["annotations"])


@router.get("/runs/{run_id}/annotations", response_model=list[AnnotationResponse])
def list_annotations(run_id: UUID, db: Session = Depends(get_db)):
    """List all annotations for a simulation run."""
    annotations = (
        db.query(MapAnnotation)
        .filter(MapAnnotation.run_id == run_id)
        .order_by(MapAnnotation.created_at)
        .all()
    )
    return annotations


@router.post(
    "/runs/{run_id}/annotations",
    response_model=AnnotationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_annotation(run_id: UUID, body: AnnotationCreate, db: Session = Depends(get_db)):
    """Create a new map annotation tied to a simulation run."""
    run = db.get(SimulationRun, run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")

    annotation = MapAnnotation(
        run_id=run_id,
        latitude=body.latitude,
        longitude=body.longitude,
        title=body.title,
        content=body.content,
        annotation_type=body.annotation_type,
        color=body.color,
        icon=body.icon,
        step_number=body.step_number,
    )
    db.add(annotation)
    db.commit()
    db.refresh(annotation)
    record_change(db, run.scenario_id, "annotation_added", f"Annotation added: {body.title}", {"annotation_id": str(annotation.id)})
    db.commit()
    return annotation


@router.delete("/annotations/{annotation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_annotation(annotation_id: UUID, db: Session = Depends(get_db)):
    """Delete a map annotation."""
    annotation = db.get(MapAnnotation, annotation_id)
    if not annotation:
        raise HTTPException(status_code=404, detail="Annotation not found")

    db.delete(annotation)
    db.commit()
