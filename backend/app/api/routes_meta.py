from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import get_active_extractor, get_app_settings
from app.config import Settings
from app.core.checklist import get_checklist
from app.extractors.base import BaseExtractor
from app.schemas import ChecklistItem

router = APIRouter(tags=["meta"])


@router.get("/health")
def health(
    settings: Settings = Depends(get_app_settings),
    extractor: BaseExtractor = Depends(get_active_extractor),
) -> dict:
    return {
        "status": "ok",
        "app": settings.app_name,
        "version": settings.app_version,
        "extractor_backend": extractor.backend_name,
        "processing_location": extractor.processing_location,
        "raw_messages_stored": False,
    }


@router.get("/checklist", response_model=list[ChecklistItem])
def checklist(project_type: str = Query(default="website")) -> list[ChecklistItem]:
    try:
        return get_checklist(project_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
