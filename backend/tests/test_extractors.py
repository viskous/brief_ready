import pytest

from app.config import Settings
from app.extractors.base import get_extractor, parse_extractor_json
from app.extractors.hf_lora import HFLoraExtractor
from app.extractors.rule_fallback import RuleFallbackExtractor
from app.schemas import FindingStatus


def test_parse_extractor_json_handles_markdown_fences():
    raw = """Here is the output:
```json
{
  "points": [
    {"category": "style", "status": "unclear", "summary": "Modern", "quote": "modern"}
  ]
}
```"""
    points = parse_extractor_json(raw)
    assert len(points) == 1
    assert points[0].category == "style"
    assert points[0].status == FindingStatus.UNCLEAR


def test_parse_extractor_json_skips_invalid_items():
    raw = '{"points": [{"category": "style", "summary": "ok"}, {"bad": 123}]}'
    points = parse_extractor_json(raw)
    assert len(points) == 1
    assert points[0].summary == "ok"


def test_hf_lora_extractor_uses_prompt_and_parses_output():
    captured_prompts: list[str] = []

    def fake_generate(prompt: str) -> str:
        captured_prompts.append(prompt)
        return (
            '{"points": [{"category": "project_type", "status": "confirmed", '
            '"summary": "Bakery website", "quote": "bakery website", "is_exclusion": false}]}'
        )

    extractor = HFLoraExtractor(
        base_model="Qwen/Qwen2.5-1.5B-Instruct",
        adapter_path="ml/checkpoints/briefready-lora",
        generate_fn=fake_generate,
    )
    points = extractor.extract("Build a bakery website.")

    assert len(captured_prompts) == 1
    assert "pages_features" in captured_prompts[0]
    assert len(points) == 1
    assert points[0].quote == "bakery website"


def test_rule_fallback_extractor_extracts_vague_terms_and_exclusions():
    extractor = RuleFallbackExtractor()
    points = extractor.extract("Build a modern website quickly. No login needed.")

    categories = {(p.category, p.status, p.is_exclusion) for p in points}
    assert ("project_type", FindingStatus.CONFIRMED, False) in categories
    assert ("style", FindingStatus.UNCLEAR, False) in categories
    assert ("timeline", FindingStatus.UNCLEAR, False) in categories
    assert ("pages_features", FindingStatus.CONFIRMED, True) in categories


def test_get_extractor_factory():
    fallback = get_extractor(Settings(extractor_backend="rule_fallback"))
    hf = get_extractor(Settings(extractor_backend="hf_lora"))
    assert isinstance(fallback, RuleFallbackExtractor)
    assert isinstance(hf, HFLoraExtractor)
    with pytest.raises(ValueError, match="Unsupported extractor_backend"):
        get_extractor(Settings(extractor_backend="unknown"))


def test_parse_extractor_json_repairs_missing_trailing_brace():
    raw = (
        '{"points": [{"category": "style", "status": "unclear", '
        '"summary": "Modern", "quote": "modern"}]'
    )
    points = parse_extractor_json(raw)
    assert len(points) == 1
    assert points[0].quote == "modern"
