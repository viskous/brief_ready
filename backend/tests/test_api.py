from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_active_extractor, get_brief_repository
from app.db.repository import BriefRepository
from app.extractors.base import BaseExtractor
from app.extractors.rule_fallback import RuleFallbackExtractor
from app.main import app
from app.schemas import ExtractedPoint, FindingStatus


class StubReplyExtractor(BaseExtractor):
    backend_name = "stub_test"
    processing_location = "local_test"

    def extract(self, message: str, project_type: str = "website") -> list[ExtractedPoint]:
        return [
            ExtractedPoint(
                category="style",
                status=FindingStatus.CONFIRMED,
                summary="Like linear.app and stripe.com",
                quote="linear.app and stripe.com",
            ),
            ExtractedPoint(
                category="timeline",
                status=FindingStatus.CONFIRMED,
                summary="Live by May 20",
                quote="May 20",
            ),
        ]


@pytest.fixture
def client(tmp_path: Path):
    repo = BriefRepository(str(tmp_path / "api_test.db"))
    app.dependency_overrides[get_brief_repository] = lambda: repo
    app.dependency_overrides[get_active_extractor] = RuleFallbackExtractor
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_checklist_endpoint(client: TestClient):
    res = client.get("/api/v1/checklist?project_type=website")
    assert res.status_code == 200
    items = res.json()
    assert len(items) == 6
    assert items[0]["id"] == "project_type"

    bad = client.get("/api/v1/checklist?project_type=video")
    assert bad.status_code == 400


def test_analyze_endpoint_returns_findings_exclusions_and_readiness(client: TestClient):
    res = client.post(
        "/api/v1/analyze",
        json={"message": "Build a modern website quickly. No login needed."},
    )
    assert res.status_code == 200
    data = res.json()

    assert data["processing_info"]["raw_message_stored"] is False
    assert data["readiness"]["confirmed_count"] == 1
    assert data["readiness"]["unclear_count"] == 2
    assert data["readiness"]["missing_count"] == 3
    assert data["readiness"]["ready_for_approval"] is False
    assert len(data["exclusions"]) == 1
    assert data["exclusions"][0]["quote"] == "No login needed"


def test_incorporate_reply_updates_open_items_without_losing_confirmed(client: TestClient):
    initial = client.post(
        "/api/v1/analyze",
        json={"message": "Build a modern website quickly."},
    ).json()

    app.dependency_overrides[get_active_extractor] = lambda: StubReplyExtractor()
    updated = client.post(
        "/api/v1/analyze/incorporate",
        json={
            "previous_findings": initial["findings"],
            "previous_exclusions": initial["exclusions"],
            "reply_message": "We like linear.app and stripe.com, and need it live by May 20.",
        },
    )
    assert updated.status_code == 200
    data = updated.json()
    by_cat = {f["category"]: f for f in data["findings"]}

    assert by_cat["project_type"]["status"] == "confirmed"
    assert by_cat["style"]["status"] == "confirmed"
    assert by_cat["timeline"]["status"] == "confirmed"
    assert data["readiness"]["confirmed_count"] == 3
    assert data["readiness"]["open_decisions_count"] == 3


def test_brief_approval_and_change_tracking_flow(client: TestClient):
    create_res = client.post(
        "/api/v1/briefs",
        json={
            "project_title": "Acme Bakery Site",
            "client_name": "Acme",
            "approved_by": "Acme + Vishnu",
            "items": [
                {
                    "category": "project_type",
                    "label": "Project Type",
                    "status": "confirmed",
                    "value": "Bakery website",
                },
                {
                    "category": "pages_features",
                    "label": "Pages & Features",
                    "status": "confirmed",
                    "value": "Home, Menu, Contact",
                },
            ],
            "exclusions": [
                {
                    "category": "pages_features",
                    "label": "Pages & Features",
                    "status": "confirmed",
                    "value": "No login needed",
                    "is_exclusion": True,
                }
            ],
            "open_questions": ["What exact date must the website be live?"],
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    brief_id = created["id"]
    assert created["version"] == 1

    get_res = client.get(f"/api/v1/briefs/{brief_id}")
    assert get_res.status_code == 200
    assert get_res.json()["project_title"] == "Acme Bakery Site"

    list_res = client.get("/api/v1/briefs")
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1

    diff_res = client.post(
        f"/api/v1/briefs/{brief_id}/check-changes",
        json={
            "items": [
                {
                    "category": "project_type",
                    "label": "Project Type",
                    "status": "confirmed",
                    "value": "Bakery website",
                },
                {
                    "category": "pages_features",
                    "label": "Pages & Features",
                    "status": "confirmed",
                    "value": "Home, Menu, Contact, Online Checkout",
                },
            ],
            "exclusions": created["exclusions"],
        },
    )
    assert diff_res.status_code == 200
    diff_data = diff_res.json()
    assert diff_data["has_changes"] is True
    assert diff_data["changes"][0]["change_type"] == "modified_scope"


def test_missing_brief_returns_404(client: TestClient):
    assert client.get("/api/v1/briefs/999").status_code == 404
    assert (
        client.post("/api/v1/briefs/999/check-changes", json={"items": []}).status_code == 404
    )
