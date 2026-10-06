from fastapi import APIRouter

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/logistics", tags=["Logistics"])


@router.get("/operational")
async def get_operational_logistics():
    return load_package_seed("logistics_operational.json")


@router.get("/supply-chains")
async def get_supply_chains():
    return load_package_seed("supply_chains.json")
