import json
from pathlib import Path

from scripts.run_baseline import run_inference_on_dataset
from src.dataset_schema import DatasetExample
from src.validate_dataset import load_and_validate_jsonl

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def test_run_inference_on_dataset_writes_predictions_and_scores(tmp_path: Path):
    examples, errors = load_and_validate_jsonl(DATA_DIR / "eval_unseen.jsonl")
    assert errors == []

    def fake_model(ex: DatasetExample) -> str:
        return json.dumps({"points": [p.model_dump(mode="json") for p in ex.points]})

    out_file = tmp_path / "preds.jsonl"
    preds, report = run_inference_on_dataset(examples, fake_model, output_path=out_file)

    assert out_file.exists()
    assert len(preds) == len(examples)
    assert report.status_accuracy == 1.0
    assert report.invented_requirements_count == 0
    assert report.missed_gaps_count == 0
