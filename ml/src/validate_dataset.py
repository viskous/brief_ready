import json
import sys
from pathlib import Path

from pydantic import ValidationError

from app.core.checklist import get_checklist_map
from app.core.quote_verifier import verify_quote
from app.schemas import FindingStatus
from src.dataset_schema import DatasetExample


def validate_example(example: DatasetExample) -> list[str]:
    """Return a list of validation errors for one labeled example."""
    errors: list[str] = []
    try:
        checklist_map = get_checklist_map(example.project_type)
    except ValueError as exc:
        return [f"[{example.id}] {exc}"]

    for idx, point in enumerate(example.points):
        if point.category not in checklist_map:
            errors.append(
                f"[{example.id}] point[{idx}] unknown category '{point.category}'"
            )
        if point.status == FindingStatus.MISSING:
            errors.append(
                f"[{example.id}] point[{idx}] should not use status 'missing' in extracted points"
            )
        result = verify_quote(example.message, point.quote)
        if not result.verified:
            errors.append(
                f"[{example.id}] point[{idx}] quote {point.quote!r} not found in message"
            )

    if example.expected_statuses:
        for cat in example.expected_statuses:
            if cat not in checklist_map:
                errors.append(f"[{example.id}] expected_statuses has unknown category '{cat}'")

    return errors


def load_and_validate_jsonl(path: Path) -> tuple[list[DatasetExample], list[str]]:
    """Load a JSONL dataset file and validate schema + quote grounding."""
    examples: list[DatasetExample] = []
    errors: list[str] = []

    for line_no, raw_line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        try:
            data = json.loads(line)
            example = DatasetExample.model_validate(data)
        except (json.JSONDecodeError, ValidationError) as exc:
            errors.append(f"Line {line_no}: {exc}")
            continue

        examples.append(example)
        errors.extend(validate_example(example))

    return examples, errors


def main(argv: list[str]) -> int:
    if len(argv) < 2:
        print("Usage: uv run python -m src.validate_dataset <path/to/file.jsonl>")
        return 1

    path = Path(argv[1])
    if not path.exists():
        print(f"File not found: {path}")
        return 1

    examples, errors = load_and_validate_jsonl(path)
    if errors:
        print(f"Found {len(errors)} error(s) across {len(examples)} example(s):")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"Valid dataset: {len(examples)} example(s), 0 errors.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
