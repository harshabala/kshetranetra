from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_admin_user
from app.models.exercise import MilitaryExercise
from app.models.user import User
from app.schemas.exercises import MilitaryExerciseCreate, MilitaryExerciseUpdate
from app.services.domain_serializers import exercise_dict

router = APIRouter(prefix="/exercises", tags=["Military Exercises"])

SEED_FILE = "app/seed/military_exercises.json"


def load_exercises_json() -> list[dict]:
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def get_exercises(db: Session) -> list[dict]:
    if db.query(MilitaryExercise).count() > 0:
        return [exercise_dict(row) for row in db.query(MilitaryExercise).all()]
    return load_exercises_json()


@router.get("/")
async def get_all_exercises(db: Session = Depends(get_db)):
    return get_exercises(db)


@router.get("/by-participant/{country_code}")
async def get_exercises_by_participant(country_code: str, db: Session = Depends(get_db)):
    code = country_code.upper()
    return [
        ex
        for ex in get_exercises(db)
        if code in [p.upper() for p in ex.get("participants", [])]
    ]


@router.get("/by-type/{exercise_type}")
async def get_exercises_by_type(exercise_type: str, db: Session = Depends(get_db)):
    return [ex for ex in get_exercises(db) if ex.get("type", "").lower() == exercise_type.lower()]


def _parse_start_date(value: str | None) -> datetime | None:
    if not value:
        return None
    parsed = datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def _find_exercise_row(db: Session, exercise_name: str) -> MilitaryExercise | None:
    for row in db.query(MilitaryExercise).all():
        exercise = exercise_dict(row)
        if exercise.get("name", "").lower() == exercise_name.lower():
            return row
    return None


@router.post("/", status_code=201)
async def create_exercise(
    body: MilitaryExerciseCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    if _find_exercise_row(db, body.name):
        raise HTTPException(status_code=409, detail=f"Exercise already exists: {body.name}")
    payload = body.model_dump()
    row = MilitaryExercise(
        id=uuid.uuid4(),
        name=body.name,
        exercise_type=body.type,
        participating_countries=body.participants,
        start_date=_parse_start_date(body.start_date),
        location=body.location,
        status=body.status,
        description=body.description,
        objectives=payload,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return exercise_dict(row)


@router.put("/{exercise_name}")
async def update_exercise(
    exercise_name: str,
    body: MilitaryExerciseUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_exercise_row(db, exercise_name)
    if not row:
        raise HTTPException(status_code=404, detail="Exercise not found")
    exercise = exercise_dict(row) or {"name": exercise_name}
    updates = body.model_dump(exclude_unset=True)
    exercise.update(updates)
    row.objectives = exercise
    if body.type is not None:
        row.exercise_type = body.type
    if body.participants is not None:
        row.participating_countries = body.participants
    if body.location is not None:
        row.location = body.location
    if body.start_date is not None:
        row.start_date = _parse_start_date(body.start_date)
    if body.status is not None:
        row.status = body.status
    if body.description is not None:
        row.description = body.description
    db.commit()
    db.refresh(row)
    return exercise_dict(row)


@router.delete("/{exercise_name}", status_code=204)
async def delete_exercise(
    exercise_name: str,
    db: Session = Depends(get_db),
    _admin: User = Depends(get_admin_user),
):
    row = _find_exercise_row(db, exercise_name)
    if not row:
        raise HTTPException(status_code=404, detail="Exercise not found")
    db.delete(row)
    db.commit()
    return None


@router.get("/{exercise_name}")
async def get_exercise(exercise_name: str, db: Session = Depends(get_db)):
    for ex in get_exercises(db):
        if ex.get("name", "").lower() == exercise_name.lower():
            return ex
    raise HTTPException(status_code=404, detail="Exercise not found")