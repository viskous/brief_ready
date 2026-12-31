import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS briefs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    version INTEGER NOT NULL,
    parent_brief_id INTEGER NULL,
    project_title TEXT NOT NULL,
    client_name TEXT NOT NULL DEFAULT '',
    project_type TEXT NOT NULL DEFAULT 'website',
    approved_by TEXT NOT NULL DEFAULT '',
    approved_at TEXT NOT NULL,
    items_json TEXT NOT NULL,
    exclusions_json TEXT NOT NULL,
    open_questions_json TEXT NOT NULL,
    FOREIGN KEY (parent_brief_id) REFERENCES briefs(id)
);
"""


@contextmanager
def get_connection(db_path: str) -> Iterator[sqlite3.Connection]:
    path = Path(db_path)
    if path.parent != Path("."):
        path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path))
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db(db_path: str) -> None:
    """Create the approved-briefs SQLite table if it does not exist."""
    with get_connection(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
