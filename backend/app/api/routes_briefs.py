from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_brief_repository
from app.core.change_tracker import detect_scope_changes
from app.db.repository import BriefRepository
from app.schemas import BriefCreate, BriefRecord, ChangeCheckRequest, ChangeCheckResponse

router = APIRouter(prefix="/briefs", tags=["briefs"])


@router.post("", response_model=BriefRecord, status_code=status.HTTP_201_CREATED)
def create_brief(
    payload: BriefCreate,
    repo: BriefRepository = Depends(get_brief_repository),
) -> BriefRecord:
    try:
        return repo.create_brief(payload)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("", response_model=list[BriefRecord])
def list_briefs(
    limit: int = Query(default=50, ge=1, le=200),
    repo: BriefRepository = Depends(get_brief_repository),
) -> list[BriefRecord]:
    return repo.list_briefs(limit=limit)


@router.get("/{brief_id}", response_model=BriefRecord)
def get_brief(
    brief_id: int,
    repo: BriefRepository = Depends(get_brief_repository),
) -> BriefRecord:
    record = repo.get_brief(brief_id)
    if record is None:
        raise HTTPException(status_code=404, detail=f"Brief {brief_id} not found.")
    return record


@router.post("/{brief_id}/check-changes", response_model=ChangeCheckResponse)
def check_changes(
    brief_id: int,
    payload: ChangeCheckRequest,
    repo: BriefRepository = Depends(get_brief_repository),
) -> ChangeCheckResponse:
    record = repo.get_brief(brief_id)
    if record is None:
        raise HTTPException(status_code=404, detail=f"Brief {brief_id} not found.")
    return detect_scope_changes(record, payload.items, payload.exclusions)
