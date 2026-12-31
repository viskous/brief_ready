import argparse
import json
from dataclasses import asdict, dataclass
from pathlib import Path

from app.core.gap_analyzer import analyze_gaps
from app.core.quote_verifier import verify_quote
from app.extractors.base import BaseExtractor
from app.schemas import ExtractedPoint, FindingStatus
from src.dataset_schema import DatasetExample
from src.validate_dataset import load_and_validate_jsonl


@dataclass
class EvalReport:
    total_examples: int
    total_predicted_points: int
    unverified_quotes_count: int
    quote_verification_rate: float
    invented_requirements_count: int
    missed_gaps_count: int
    total_expected_gaps: int
    missed_gap_rate: float
    status_correct: int
    status_total: int
    status_accuracy: float


def evaluate_predictions(
    examples: list[DatasetExample],
    predictions: dict[str, list[ExtractedPoint]],
) -> EvalReport:
    """Compute Slide 9 extraction & gap metrics against labeled examples."""
    total_points = 0
    unverified_quotes = 0
    invented_requirements = 0
    missed_gaps = 0
    total_expected_gaps = 0
    status_correct = 0
    status_total = 0

    for ex in examples:
        pred_points = predictions.get(ex.id, [])
        total_points += len(pred_points)

        for point in pred_points:
            vr = verify_quote(ex.message, point.quote)
            if not vr.verified:
                unverified_quotes += 1
                invented_requirements += 1
            elif (
                not point.is_exclusion
                and ex.expected_statuses
                and ex.expected_statuses.get(point.category) == FindingStatus.MISSING
            ):
                invented_requirements += 1

        findings, _, _ = analyze_gaps(ex.message, pred_points, ex.project_type)
        actual_statuses = {f.category: f.status for f in findings}

        if ex.expected_statuses:
            for cat, expected_status in ex.expected_statuses.items():
                status_total += 1
                actual_status = actual_statuses.get(cat, FindingStatus.MISSING)
                if actual_status == expected_status:
                    status_correct += 1
                if expected_status != FindingStatus.CONFIRMED:
                    total_expected_gaps += 1
                    if actual_status == FindingStatus.CONFIRMED:
                        missed_gaps += 1

    quote_rate = (
        round((total_points - unverified_quotes) / total_points, 4)
        if total_points
        else 1.0
    )
    missed_gap_rate = (
        round(missed_gaps / total_expected_gaps, 4) if total_expected_gaps else 0.0
    )
    status_accuracy = round(status_correct / status_total, 4) if status_total else 1.0

    return EvalReport(
        total_examples=len(examples),
        total_predicted_points=total_points,
        unverified_quotes_count=unverified_quotes,
        quote_verification_rate=quote_rate,
        invented_requirements_count=invented_requirements,
        missed_gaps_count=missed_gaps,
        total_expected_gaps=total_expected_gaps,
        missed_gap_rate=missed_gap_rate,
        status_correct=status_correct,
        status_total=status_total,
        status_accuracy=status_accuracy,
    )


def evaluate_extractor(
    examples: list[DatasetExample],
    extractor: BaseExtractor,
) -> EvalReport:
    predictions = {
        ex.id: extractor.extract(ex.message, project_type=ex.project_type)
        for ex in examples
    }
    return evaluate_predictions(examples, predictions)


def _load_predictions_jsonl(path: Path) -> dict[str, list[ExtractedPoint]]:
    preds: dict[str, list[ExtractedPoint]] = {}
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line:
            continue
        row = json.loads(line)
        preds[row["id"]] = [ExtractedPoint.model_validate(p) for p in row.get("points", [])]
    return preds


def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate BriefReady extraction predictions.")
    parser.add_argument("--dataset", type=Path, default=Path("data/eval_unseen.jsonl"))
    parser.add_argument("--predictions", type=Path, default=None)
    args = parser.parse_args()

    examples, errors = load_and_validate_jsonl(args.dataset)
    if errors:
        print(f"Dataset validation failed with {len(errors)} error(s).")
        return 1

    if args.predictions is not None:
        preds = _load_predictions_jsonl(args.predictions)
        report = evaluate_predictions(examples, preds)
    else:
        from app.extractors.rule_fallback import RuleFallbackExtractor

        report = evaluate_extractor(examples, RuleFallbackExtractor())

    print(json.dumps(asdict(report), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
