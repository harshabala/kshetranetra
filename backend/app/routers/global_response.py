from fastapi import APIRouter

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/global-response", tags=["Global Response"])


@router.get("/timeline")
async def get_response_timeline():
    return load_package_seed("global_response_events.json")
