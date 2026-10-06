from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/theaters", tags=["Theaters"])


def load_data():
    return load_package_seed("theaters_of_operations.json", missing="swallow")

@router.get("/")
def get_all_theaters():
    return load_data()

@router.get("/{theater_id}")
def get_theater(theater_id: str):
    data = load_data()
    for item in data:
        if item.get("id") == theater_id:
            return item
            
    # Also support index-based access
    if theater_id.isdigit():
        index = int(theater_id)
        if 0 <= index < len(data):
            return data[index]
            
    raise HTTPException(status_code=404, detail="Theater not found")
