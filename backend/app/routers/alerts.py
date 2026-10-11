from fastapi import APIRouter, HTTPException

from app.routers.seed_json import load_cwd_seed

router = APIRouter(prefix="/alerts", tags=["Global Alert Status"])

SEED_FILE = "app/seed/alert_statuses.json"

def load_alerts():
    return load_cwd_seed(SEED_FILE)

@router.get("/")
async def get_all_alerts():
    return load_alerts()

@router.get("/{system_name}")
async def get_alert_system(system_name: str):
    alerts = load_alerts()
    for a in alerts:
        if a.get("system_name").lower() == system_name.lower():
            return a
    raise HTTPException(status_code=404, detail="Alert system not found")

@router.get("/{system_name}/current")
async def get_current_status(system_name: str):
    alerts = load_alerts()
    for a in alerts:
        if a.get("system_name").lower() == system_name.lower():
            return {"system": a.get("system_name"), "status": a.get("current_status")}
    raise HTTPException(status_code=404, detail="Alert system not found")
