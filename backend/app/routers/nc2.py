from fastapi import APIRouter

from app.routers.seed_json import load_package_seed

router = APIRouter(prefix="/nc2", tags=["Nuclear Command & Control"])


@router.get("/hierarchy")
async def get_command_hierarchy():
    return load_package_seed("command_hierarchy.json")


@router.get("/forces")
async def get_nuclear_forces():
    return load_package_seed("nuclear_forces.json")
