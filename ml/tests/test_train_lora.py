from pathlib import Path

import pytest

from scripts.train_lora import TrainConfig, prepare_sft_records

DATA_DIR = Path(__file__).resolve().parents[1] / "data"


def test_prepare_sft_records_formats_all_train_examples():
    records = prepare_sft_records(DATA_DIR / "train.jsonl")
    assert len(records) >= 8
    first = records[0]
    assert [m["role"] for m in first["messages"]] == ["system", "user", "assistant"]


def test_prepare_sft_records_rejects_bad_quotes(tmp_path: Path):
    bad_file = tmp_path / "bad.jsonl"
    bad_file.write_text(
        '{"id": "bad", "message": "Build a site.", "points": '
        '[{"category": "timeline", "status": "confirmed", '
        '"summary": "By May", "quote": "by May", "is_exclusion": false}]}\n',
        encoding="utf-8",
    )
    with pytest.raises(ValueError, match="validation errors"):
        prepare_sft_records(bad_file)


def test_train_config_defaults_target_qwen_1_5b():
    cfg = TrainConfig()
    assert cfg.base_model == "Qwen/Qwen2.5-1.5B-Instruct"
    assert cfg.use_4bit is True
