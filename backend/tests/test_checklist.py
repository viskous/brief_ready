import pytest

from app.core.checklist import get_checklist, get_checklist_map
from app.schemas import AnalyzeRequest, FindingStatus


def test_website_checklist_has_expected_items():
    items = get_checklist("website")
    ids = [item.id for item in items]
    assert ids == [
        "project_type",
        "style",
        "timeline",
        "pages_features",
        "content_assets",
        "completion_criteria",
    ]


def test_checklist_map_lookup():
    mapping = get_checklist_map("website")
    assert "modern" in mapping["style"].vague_terms
    assert "quickly" in mapping["timeline"].vague_terms


def test_unsupported_project_type_raises():
    with pytest.raises(ValueError, match="Unsupported project_type"):
        get_checklist("mobile_app")


def test_analyze_request_rejects_empty_message():
    with pytest.raises(ValueError):
        AnalyzeRequest(message="")


def test_finding_status_values():
    assert FindingStatus.CONFIRMED.value == "confirmed"
    assert FindingStatus.UNCLEAR.value == "unclear"
    assert FindingStatus.MISSING.value == "missing"
