from fastapi import APIRouter, HTTPException
import json
import os

router = APIRouter(prefix="/api/exercises", tags=["Military Exercises"])

SEED_FILE = "app/seed/military_exercises.json"

def load_exercises():
    if not os.path.exists(SEED_FILE):
        return []
    with open(SEED_FILE, "r") as f:
        return json.load(f)

@router.get("/")
async def get_all_exercises():
    return load_exercises()

@router.get("/{exercise_name}")
async def get_exercise(exercise_name: str):
    exercises = load_exercises()
    for ex in exercises:
        if ex.get("name").lower() == exercise_name.lower():
            return ex
    raise HTTPException(status_code=404, detail="Exercise not found")

@router.get("/by-participant/{country_code}")
async def get_exercises_by_participant(country_code: str):
    exercises = load_exercises()
    return [ex for ex in exercises if country_code.upper() in [p.upper() for p in ex.get("participants", [])]]

@router.get("/by-type/{exercise_type}")
async def get_exercises_by_type(exercise_type: str):
    exercises = load_exercises()
    return [ex for ex in exercises if ex.get("type").lower() == exercise_type.lower()]
