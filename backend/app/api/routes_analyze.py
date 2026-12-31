from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_active_extractor
from app.core.contradictions import detect_contradictions
from app.core.gap_analyzer import analyze_gaps, compute_readiness
from app.extractors.base import BaseExtractor
from app.schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    Finding,
    FindingStatus,
    IncorporateReplyRequest,
    ProcessingInfo,
)

router = APIRouter(prefix="/analyze", tags=["analyze"])


def _run_analysis(
    message: str,
    project_type: str,
    extractor: BaseExtractor,
) -> AnalyzeResponse:
    try:
        points = extractor.extract(message, project_type=project_type)
        findings, exclusions, readiness = analyze_gaps(
            message,
            points,
            project_type=project_type,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    contradictions = detect_contradictions(message)
    return AnalyzeResponse(
        project_type=project_type.strip().lower(),
        findings=findings,
        exclusions=exclusions,
        contradictions=contradictions,
        readiness=readiness,
        processing_info=ProcessingInfo(
            backend=extractor.backend_name,
            location=extractor.processing_location,
            raw_message_stored=False,
        ),
    )


def _merge_findings(
    previous: list[Finding],
    incoming: list[Finding],
) -> list[Finding]:
    incoming_by_cat = {f.category: f for f in incoming}
    merged: list[Finding] = []

    for prev in previous:
        inc = incoming_by_cat.get(prev.category)
        if inc is None:
            merged.append(prev)
            continue

        should_replace = inc.status == FindingStatus.CONFIRMED or (
            prev.status == FindingStatus.MISSING and inc.status != FindingStatus.MISSING
        )
        merged.append(inc if should_replace else prev)

    existing_cats = {f.category for f in merged}
    for inc in incoming:
        if inc.category not in existing_cats:
            merged.append(inc)
    return merged


def _merge_exclusions(
    previous: list[Finding],
    incoming: list[Finding],
) -> list[Finding]:
    seen = {(" ".join(e.value.split()).casefold(), e.category) for e in previous}
    merged = list(previous)
    for exc in incoming:
        key = (" ".join(exc.value.split()).casefold(), exc.category)
        if key not in seen:
            seen.add(key)
            merged.append(exc)
    return merged


@router.post("", response_model=AnalyzeResponse)
def analyze_message(
    payload: AnalyzeRequest,
    extractor: BaseExtractor = Depends(get_active_extractor),
) -> AnalyzeResponse:
    """Analyze a client message in memory without storing the raw text."""
    return _run_analysis(payload.message, payload.project_type, extractor)


@router.post("/incorporate", response_model=AnalyzeResponse)
def incorporate_reply(
    payload: IncorporateReplyRequest,
    extractor: BaseExtractor = Depends(get_active_extractor),
) -> AnalyzeResponse:
    """Merge a client's reply into prior findings while preserving confirmed items."""
    reply_result = _run_analysis(payload.reply_message, payload.project_type, extractor)
    merged_findings = _merge_findings(payload.previous_findings, reply_result.findings)
    merged_exclusions = _merge_exclusions(payload.previous_exclusions, reply_result.exclusions)
    readiness = compute_readiness(merged_findings)

    return AnalyzeResponse(
        project_type=reply_result.project_type,
        findings=merged_findings,
        exclusions=merged_exclusions,
        contradictions=reply_result.contradictions,
        readiness=readiness,
        processing_info=reply_result.processing_info,
    )
