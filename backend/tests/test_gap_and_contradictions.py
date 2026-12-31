from app.core.contradictions import detect_contradictions
from app.core.gap_analyzer import analyze_gaps
from app.schemas import ExtractedPoint, FindingStatus


def test_vague_message_flags_unclear_and_missing_items():
    msg = "Build a modern website quickly."
    points = [
        ExtractedPoint(
            category="project_type",
            status=FindingStatus.CONFIRMED,
            summary="A website",
            quote="website",
        ),
        ExtractedPoint(
            category="style",
            status=FindingStatus.CONFIRMED,
            summary="Modern look",
            quote="modern",
        ),
        ExtractedPoint(
            category="timeline",
            status=FindingStatus.CONFIRMED,
            summary="Fast delivery",
            quote="quickly",
        ),
    ]

    findings, exclusions, readiness = analyze_gaps(msg, points)
    by_cat = {f.category: f for f in findings}

    assert by_cat["project_type"].status == FindingStatus.CONFIRMED
    assert by_cat["project_type"].quote_verified is True

    # Vague quotes ('modern', 'quickly') are downgraded to UNCLEAR with focused questions
    assert by_cat["style"].status == FindingStatus.UNCLEAR
    assert by_cat["style"].question is not None
    assert by_cat["timeline"].status == FindingStatus.UNCLEAR
    assert by_cat["timeline"].question is not None

    # Unmentioned checklist categories become MISSING
    assert by_cat["pages_features"].status == FindingStatus.MISSING
    assert by_cat["content_assets"].status == FindingStatus.MISSING
    assert by_cat["completion_criteria"].status == FindingStatus.MISSING

    assert exclusions == []
    assert readiness.confirmed_count == 1
    assert readiness.unclear_count == 2
    assert readiness.missing_count == 3
    assert readiness.open_decisions_count == 5
    assert readiness.ready_for_approval is False


def test_unverified_quote_cannot_be_confirmed_and_flags_review():
    msg = "Need a portfolio website for my architecture studio."
    points = [
        ExtractedPoint(
            category="timeline",
            status=FindingStatus.CONFIRMED,
            summary="Launch by May 1",
            quote="by May 1",  # Not in the message
        )
    ]

    findings, _, readiness = analyze_gaps(msg, points)
    timeline = next(f for f in findings if f.category == "timeline")

    assert timeline.quote_verified is False
    assert timeline.needs_review is True
    assert timeline.status == FindingStatus.UNCLEAR
    assert readiness.ready_for_approval is False


def test_exclusions_are_tracked_separately():
    msg = "Build a bakery website. No login needed."
    points = [
        ExtractedPoint(
            category="pages_features",
            status=FindingStatus.CONFIRMED,
            summary="No user login required",
            quote="No login needed",
            is_exclusion=True,
        )
    ]

    findings, exclusions, _ = analyze_gaps(msg, points)

    assert len(exclusions) == 1
    assert exclusions[0].is_exclusion is True
    assert exclusions[0].quote_verified is True
    assert exclusions[0].status == FindingStatus.CONFIRMED
    # Exclusion does not count as confirming Pages & Features
    pages = next(f for f in findings if f.category == "pages_features")
    assert pages.status == FindingStatus.MISSING


def test_detects_one_page_vs_separate_pages_contradiction():
    msg = "I want a one page site with separate pages for About, Menu, and Contact."
    contradictions = detect_contradictions(msg)

    assert len(contradictions) == 1
    assert contradictions[0].topic == "Page Structure"
    assert contradictions[0].quotes == ["one page", "separate pages"]


def test_detects_auth_contradiction():
    msg = "No login required, just a customer portal where users see orders."
    contradictions = detect_contradictions(msg)

    assert len(contradictions) == 1
    assert contradictions[0].topic == "Authentication Scope"
