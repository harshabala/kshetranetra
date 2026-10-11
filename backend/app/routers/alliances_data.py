from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/alliances-data", tags=["Alliances"])


def load_data():
    return load_package_seed("alliances_deep.json", missing="swallow")

@router.get("/")
def get_all_alliances():
    return load_data()

@router.get("/{alliance_id}")
def get_alliance(alliance_id: str):
    data = load_data()
    for item in data:
        if item.get("id") == alliance_id:
            return item
            
    # Support numeric ID lookup
    if alliance_id.isdigit():
        index = int(alliance_id)
        if 0 <= index < len(data):
            return data[index]
            
    raise HTTPException(status_code=404, detail="Alliance not found")
