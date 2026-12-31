import json
import sqlite3
from datetime import UTC, datetime

from app.db.database import get_connection, init_db
from app.schemas import BriefCreate, BriefItem, BriefRecord


class BriefRepository:
    """SQLite persistence for approved, dated briefs (never raw client messages)."""

    def __init__(self, db_path: str) -> None:
        self.db_path = db_path
        init_db(db_path)

    def _row_to_record(self, row: sqlite3.Row) -> BriefRecord:
        items = [BriefItem.model_validate(i) for i in json.loads(row["items_json"])]
        exclusions = [BriefItem.model_validate(e) for e in json.loads(row["exclusions_json"])]
        open_questions = list(json.loads(row["open_questions_json"]))
        return BriefRecord(
            id=row["id"],
            version=row["version"],
            parent_brief_id=row["parent_brief_id"],
            project_title=row["project_title"],
            client_name=row["client_name"],
            project_type=row["project_type"],
            approved_by=row["approved_by"],
            approved_at=row["approved_at"],
            items=items,
            exclusions=exclusions,
            open_questions=open_questions,
        )

    def create_brief(self, payload: BriefCreate) -> BriefRecord:
        version = 1
        if payload.parent_brief_id is not None:
            parent = self.get_brief(payload.parent_brief_id)
            if parent is None:
                raise ValueError(f"Parent brief {payload.parent_brief_id} not found.")
            version = parent.version + 1

        approved_at = datetime.now(UTC).isoformat()
        items_json = json.dumps([item.model_dump() for item in payload.items])
        exclusions_json = json.dumps([exc.model_dump() for exc in payload.exclusions])
        questions_json = json.dumps(payload.open_questions)

        with get_connection(self.db_path) as conn:
            cursor = conn.execute(
                """
                INSERT INTO briefs (
                    version, parent_brief_id, project_title, client_name,
                    project_type, approved_by, approved_at,
                    items_json, exclusions_json, open_questions_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    version,
                    payload.parent_brief_id,
                    payload.project_title.strip(),
                    payload.client_name.strip(),
                    payload.project_type.strip().lower(),
                    payload.approved_by.strip(),
                    approved_at,
                    items_json,
                    exclusions_json,
                    questions_json,
                ),
            )
            brief_id = cursor.lastrowid

        record = self.get_brief(int(brief_id))
        assert record is not None
        return record

    def get_brief(self, brief_id: int) -> BriefRecord | None:
        with get_connection(self.db_path) as conn:
            row = conn.execute("SELECT * FROM briefs WHERE id = ?", (brief_id,)).fetchone()
        return self._row_to_record(row) if row is not None else None

    def list_briefs(self, limit: int = 50) -> list[BriefRecord]:
        with get_connection(self.db_path) as conn:
            rows = conn.execute(
                "SELECT * FROM briefs ORDER BY id DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._row_to_record(row) for row in rows]
