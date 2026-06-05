from __future__ import annotations

import json
import os

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.exercise import MilitaryExercise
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


@router.get("/{exercise_name}")
async def get_exercise(exercise_name: str, db: Session = Depends(get_db)):
    for ex in get_exercises(db):
        if ex.get("name", "").lower() == exercise_name.lower():
            return ex
    raise HTTPException(status_code=404, detail="Exercise not found")