import re

from app.core.checklist import get_checklist, get_checklist_map
from app.core.quote_verifier import verify_quote
from app.schemas import (
    ChecklistItem,
    ExtractedPoint,
    Finding,
    FindingStatus,
    ReadinessSummary,
)


def _contains_only_vague_detail(quote: str, item: ChecklistItem) -> bool:
    """Flag short quotes that rely on vague terms (e.g. 'modern website', 'quickly')."""
    if not item.vague_terms or not quote.strip():
        return False
    words = re.findall(r"[a-z0-9]+", quote.lower())
    if not words or len(words) > 3:
        return False
    return any(term in words for term in item.vague_terms)


def _build_checklist_finding(
    message: str,
    item: ChecklistItem,
    points: list[ExtractedPoint],
) -> Finding:
    if not points:
        return Finding(
            category=item.id,
            label=item.label,
            status=FindingStatus.MISSING,
            value="",
            quote="",
            quote_verified=False,
            quote_span=None,
            needs_review=False,
            question=item.default_question,
            is_exclusion=False,
        )

    primary = points[0]
    combined_value = "; ".join(p.summary.strip() for p in points if p.summary.strip())
    verification = verify_quote(message, primary.quote)
    needs_review = not verification.verified

    status = primary.status
    if status == FindingStatus.CONFIRMED and (
        not verification.verified or _contains_only_vague_detail(primary.quote, item)
    ):
        status = FindingStatus.UNCLEAR

    question = item.default_question if status != FindingStatus.CONFIRMED else None

    return Finding(
        category=item.id,
        label=item.label,
        status=status,
        value=combined_value,
        quote=primary.quote,
        quote_verified=verification.verified,
        quote_span=verification.span,
        needs_review=needs_review,
        question=question,
        is_exclusion=False,
    )


def _build_exclusion_finding(
    message: str,
    point: ExtractedPoint,
    checklist_map: dict[str, ChecklistItem],
) -> Finding:
    verification = verify_quote(message, point.quote)
    item = checklist_map.get(point.category)
    label = item.label if item else "Out of Scope"
    status = FindingStatus.CONFIRMED if verification.verified else FindingStatus.UNCLEAR

    return Finding(
        category=point.category,
        label=label,
        status=status,
        value=point.summary.strip(),
        quote=point.quote,
        quote_verified=verification.verified,
        quote_span=verification.span,
        needs_review=not verification.verified,
        question=None,
        is_exclusion=True,
    )


def compute_readiness(findings: list[Finding]) -> ReadinessSummary:
    confirmed = sum(1 for f in findings if f.status == FindingStatus.CONFIRMED)
    unclear = sum(1 for f in findings if f.status == FindingStatus.UNCLEAR)
    missing = sum(1 for f in findings if f.status == FindingStatus.MISSING)
    open_decisions = unclear + missing
    has_unreviewed = any(f.needs_review for f in findings)

    return ReadinessSummary(
        confirmed_count=confirmed,
        unclear_count=unclear,
        missing_count=missing,
        open_decisions_count=open_decisions,
        ready_for_approval=open_decisions == 0 and not has_unreviewed,
    )


def analyze_gaps(
    message: str,
    points: list[ExtractedPoint],
    project_type: str = "website",
) -> tuple[list[Finding], list[Finding], ReadinessSummary]:
    """Reconcile extracted points against the checklist and verify all quotes."""
    checklist = get_checklist(project_type)
    checklist_map = get_checklist_map(project_type)

    grouped: dict[str, list[ExtractedPoint]] = {item.id: [] for item in checklist}
    exclusions: list[Finding] = []

    for point in points:
        if point.is_exclusion:
            exclusions.append(_build_exclusion_finding(message, point, checklist_map))
            continue
        if point.category in grouped:
            grouped[point.category].append(point)

    findings = [
        _build_checklist_finding(message, item, grouped[item.id]) for item in checklist
    ]
    readiness = compute_readiness(findings)
    return findings, exclusions, readiness
