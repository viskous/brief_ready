from pathlib import Path

from app.extractors.rule_fallback import RuleFallbackExtractor
from app.schemas import ExtractedPoint, FindingStatus
from eval.evaluate import evaluate_extractor, evaluate_predictions
from src.validate_dataset import load_and_validate_jsonl

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def test_perfect_predictions_score_zero_invented_and_zero_missed_gaps():
    examples, errors = load_and_validate_jsonl(DATA_DIR / "eval_unseen.jsonl")
    assert errors == []

    perfect = {ex.id: ex.points for ex in examples}
    report = evaluate_predictions(examples, perfect)

    assert report.invented_requirements_count == 0
    assert report.unverified_quotes_count == 0
    assert report.missed_gaps_count == 0
    assert report.status_accuracy == 1.0


def test_invented_and_missed_gaps_are_counted_accurately():
    examples, _ = load_and_validate_jsonl(DATA_DIR / "eval_unseen.jsonl")
    first = examples[0]  # "Need a sleek law firm website soon with contact form and team page."

    bad_preds = {
        first.id: [
            ExtractedPoint(
                category="content_assets",
                status=FindingStatus.CONFIRMED,
                summary="Client provides photos",
                quote="we will send photos",
            ),
            ExtractedPoint(
                category="timeline",
                status=FindingStatus.CONFIRMED,
                summary="Soon",
                quote="soon with contact form and team page",
            ),
        ]
    }
    report = evaluate_predictions([first], bad_preds)

    assert report.unverified_quotes_count == 1
    assert report.invented_requirements_count == 1
    assert report.missed_gaps_count == 1


def test_rule_fallback_baseline_runs_on_eval_unseen():
    examples, _ = load_and_validate_jsonl(DATA_DIR / "eval_unseen.jsonl")
    report = evaluate_extractor(examples, RuleFallbackExtractor())

    assert report.total_examples == len(examples)
    assert report.quote_verification_rate == 1.0
    assert report.missed_gaps_count == 0
