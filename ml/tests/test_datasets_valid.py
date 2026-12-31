from pathlib import Path

from app.core.gap_analyzer import analyze_gaps
from src.validate_dataset import load_and_validate_jsonl

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def test_train_jsonl_is_valid_and_matches_gap_analyzer():
    examples, errors = load_and_validate_jsonl(DATA_DIR / "train.jsonl")
    assert len(examples) >= 8
    assert errors == []

    for ex in examples:
        if ex.expected_statuses:
            findings, _, _ = analyze_gaps(ex.message, ex.points, ex.project_type)
            actual = {f.category: f.status for f in findings}
            assert actual == ex.expected_statuses, f"Status mismatch in {ex.id}"


def test_eval_unseen_jsonl_is_valid_and_matches_gap_analyzer():
    examples, errors = load_and_validate_jsonl(DATA_DIR / "eval_unseen.jsonl")
    assert len(examples) >= 5
    assert errors == []

    for ex in examples:
        if ex.expected_statuses:
            findings, _, _ = analyze_gaps(ex.message, ex.points, ex.project_type)
            actual = {f.category: f.status for f in findings}
            assert actual == ex.expected_statuses, f"Status mismatch in {ex.id}"
