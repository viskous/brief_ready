from pathlib import Path

import pytest

from app.core.change_tracker import detect_scope_changes
from app.db.database import get_connection
from app.db.repository import BriefRepository
from app.schemas import BriefCreate, BriefItem, FindingStatus


def _sample_items() -> list[BriefItem]:
    return [
        BriefItem(
            category="project_type",
            label="Project Type",
            status=FindingStatus.CONFIRMED,
            value="Bakery website",
        ),
        BriefItem(
            category="pages_features",
            label="Pages & Features",
            status=FindingStatus.CONFIRMED,
            value="Home, Menu, Contact form",
        ),
        BriefItem(
            category="timeline",
            label="Timeline / Launch Date",
            status=FindingStatus.MISSING,
            value="",
        ),
    ]


def test_sqlite_schema_has_no_raw_message_column(tmp_path: Path):
    db_file = str(tmp_path / "test.db")
    BriefRepository(db_file)

    with get_connection(db_file) as conn:
        cols = [row["name"] for row in conn.execute("PRAGMA table_info(briefs)").fetchall()]

    assert "raw_message" not in cols
    assert "message" not in cols
    assert "approved_at" in cols
    assert "version" in cols


def test_create_get_list_and_version_briefs(tmp_path: Path):
    repo = BriefRepository(str(tmp_path / "test.db"))
    v1 = repo.create_brief(
        BriefCreate(
            project_title="Sunrise Bakery Site",
            client_name="Maya",
            approved_by="Maya + Vishnu",
            items=_sample_items(),
            exclusions=[
                BriefItem(
                    category="pages_features",
                    label="Pages & Features",
                    status=FindingStatus.CONFIRMED,
                    value="No user login needed",
                    is_exclusion=True,
                )
            ],
            open_questions=["What exact date must the website be live?"],
        )
    )

    assert v1.version == 1
    assert v1.approved_at
    assert repo.get_brief(v1.id) == v1

    v2 = repo.create_brief(
        BriefCreate(
            project_title="Sunrise Bakery Site",
            client_name="Maya",
            approved_by="Maya + Vishnu",
            items=_sample_items(),
            parent_brief_id=v1.id,
        )
    )
    assert v2.version == 2
    assert v2.parent_brief_id == v1.id
    assert [b.id for b in repo.list_briefs()] == [v2.id, v1.id]


def test_create_brief_with_missing_parent_raises(tmp_path: Path):
    repo = BriefRepository(str(tmp_path / "test.db"))
    with pytest.raises(ValueError, match="Parent brief 999 not found"):
        repo.create_brief(
            BriefCreate(
                project_title="Test",
                items=_sample_items(),
                parent_brief_id=999,
            )
        )


def test_detect_scope_changes_flags_added_and_modified_scope(tmp_path: Path):
    repo = BriefRepository(str(tmp_path / "test.db"))
    approved = repo.create_brief(
        BriefCreate(
            project_title="Sunrise Bakery Site",
            items=_sample_items(),
            exclusions=[
                BriefItem(
                    category="pages_features",
                    label="Pages & Features",
                    status=FindingStatus.CONFIRMED,
                    value="No user login needed",
                    is_exclusion=True,
                )
            ],
        )
    )

    no_diff = detect_scope_changes(approved, approved.items, approved.exclusions)
    assert no_diff.has_changes is False
    assert no_diff.changes == []

    updated = [
        BriefItem(
            category="project_type",
            label="Project Type",
            status=FindingStatus.CONFIRMED,
            value="Bakery website",
        ),
        BriefItem(
            category="pages_features",
            label="Pages & Features",
            status=FindingStatus.CONFIRMED,
            value="Home, Menu, Contact form, Online ordering",
        ),
        BriefItem(
            category="timeline",
            label="Timeline / Launch Date",
            status=FindingStatus.CONFIRMED,
            value="May 15",
        ),
    ]
    diff = detect_scope_changes(approved, updated, approved.exclusions)

    assert diff.has_changes is True
    types = {c.category: c.change_type for c in diff.changes}
    assert types["pages_features"] == "modified_scope"
    assert types["timeline"] == "added_scope"
