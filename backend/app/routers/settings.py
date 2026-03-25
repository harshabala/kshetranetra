from fastapi import APIRouter

from app.config import settings

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/llm")
def get_llm_settings():
    return {
        "provider": settings.llm_provider,
        "model": settings.llm_model,
        "api_key_set": bool(settings.llm_api_key),
    }
