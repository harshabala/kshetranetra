from fastapi import APIRouter

from app.config import settings

router = APIRouter(tags=["settings"])


@router.get("/settings/llm")
def get_llm_settings():
    return {
        "provider": settings.llm_provider,
        "model": settings.llm_model,
        "api_key_set": bool(settings.llm_api_key),
    }
