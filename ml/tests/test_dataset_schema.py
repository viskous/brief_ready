from pathlib import Path

from app.schemas import ExtractedPoint, FindingStatus
from src.dataset_schema import DatasetExample, format_training_chat
from src.validate_dataset import load_and_validate_jsonl, validate_example


def test_valid_example_passes_validation():
    ex = DatasetExample(
        id="ex-1",
        message="Build a modern website quickly.",
        points=[
            ExtractedPoint(
                category="project_type",
                status=FindingStatus.CONFIRMED,
                summary="A website",
                quote="website",
            ),
            ExtractedPoint(
                category="style",
                status=FindingStatus.UNCLEAR,
                summary="Modern style without references",
                quote="modern",
            ),
        ],
    )
    assert validate_example(ex) == []


def test_fabricated_quote_fails_validation():
    ex = DatasetExample(
        id="ex-bad-quote",
        message="Build a bakery website.",
        points=[
            ExtractedPoint(
                category="timeline",
                status=FindingStatus.CONFIRMED,
                summary="By Friday",
                quote="by Friday",
            )
        ],
    )
    errors = validate_example(ex)
    assert len(errors) == 1
    assert "not found in message" in errors[0]


def test_format_training_chat_produces_qwen_messages():
    ex = DatasetExample(
        id="ex-chat",
        message="Need a portfolio site.",
        points=[
            ExtractedPoint(
                category="project_type",
                status=FindingStatus.CONFIRMED,
                summary="Portfolio site",
                quote="portfolio site",
            )
        ],
    )
    formatted = format_training_chat(ex)
    roles = [m["role"] for m in formatted["messages"]]
    assert roles == ["system", "user", "assistant"]
    assert "portfolio site" in formatted["messages"][2]["content"]


def test_load_and_validate_jsonl(tmp_path: Path):
    jsonl_file = tmp_path / "sample.jsonl"
    jsonl_file.write_text(
        '{"id": "1", "message": "Need a website.", "points": '
        '[{"category": "project_type", "status": "confirmed", '
        '"summary": "Website", "quote": "website", "is_exclusion": false}]}\n',
        encoding="utf-8",
    )
    examples, errors = load_and_validate_jsonl(jsonl_file)
    assert len(examples) == 1
    assert errors == []
