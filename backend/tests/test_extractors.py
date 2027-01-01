import pytest

from app.config import Settings
from app.extractors.base import get_extractor, parse_extractor_json
from app.extractors.hf_lora import HFLoraExtractor
from app.extractors.remote_hf import RemoteHFLoraExtractor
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


def test_hf_lora_resolve_torch_dtype():
    class FakeCuda:
        @staticmethod
        def is_available() -> bool:
            return False

    class FakeTorch:
        bfloat16 = "bf16"
        float16 = "fp16"
        float32 = "fp32"
        cuda = FakeCuda()

    assert HFLoraExtractor.resolve_torch_dtype(FakeTorch(), "bfloat16") == "bf16"
    assert HFLoraExtractor.resolve_torch_dtype(FakeTorch(), "auto") == "fp32"


def test_remote_hf_extractor_parses_live_colab_response():
    captured_payloads: list[dict[str, object]] = []

    def fake_transport(payload: dict[str, object]) -> str:
        captured_payloads.append(payload)
        return (
            '{"raw_output": "{\\"points\\": [{\\"category\\": \\"project_type\\", '
            '\\"status\\": \\"confirmed\\", \\"summary\\": \\"Portfolio site\\", '
            '\\"quote\\": \\"portfolio site\\", \\"is_exclusion\\": false}]}"}'
        )

    extractor = RemoteHFLoraExtractor(
        endpoint_url="https://demo.trycloudflare.com",
        transport_fn=fake_transport,
    )
    points = extractor.extract("Build a portfolio site.")

    assert len(captured_payloads) == 1
    assert len(points) == 1
    assert points[0].quote == "portfolio site"


def test_remote_hf_extractor_falls_back_to_cloud_llm_when_colab_offline():
    def offline_colab(_: dict[str, object]) -> str:
        raise RuntimeError("tunnel offline")

    captured_cloud_payloads: list[dict[str, object]] = []

    def fake_cloud(payload: dict[str, object]) -> str:
        captured_cloud_payloads.append(payload)
        return (
            '{"choices": [{"message": {"content": '
            '"{\\"points\\": [{\\"category\\": \\"project_type\\", \\"status\\": \\"confirmed\\", '
            '\\"summary\\": \\"SaaS landing page\\", \\"quote\\": \\"SaaS landing page\\", '
            '\\"is_exclusion\\": false}]}"}}]}'
        )

    extractor = RemoteHFLoraExtractor(
        endpoint_url="https://offline.trycloudflare.com",
        cloud_llm_api_key="test-key",
        cloud_llm_model="openai/gpt-oss-20b",
        transport_fn=offline_colab,
        cloud_transport_fn=fake_cloud,
    )
    points = extractor.extract("Build a SaaS landing page.")

    assert len(captured_cloud_payloads) == 1
    assert captured_cloud_payloads[0]["model"] == "openai/gpt-oss-20b"
    assert len(points) == 1
    assert points[0].quote == "SaaS landing page"


def test_remote_hf_extractor_falls_back_to_rule_when_offline():
    def offline_transport(_: dict[str, object]) -> str:
        raise RuntimeError("tunnel offline")

    extractor = RemoteHFLoraExtractor(
        endpoint_url="https://offline.trycloudflare.com",
        fallback_to_rule=True,
        transport_fn=offline_transport,
    )
    points = extractor.extract("Build a modern website quickly.")

    categories = {p.category for p in points}
    assert "project_type" in categories
    assert "timeline" in categories


def test_get_extractor_factory():
    fallback = get_extractor(Settings(extractor_backend="rule_fallback"))
    hf = get_extractor(
        Settings(
            extractor_backend="hf_lora",
            hf_torch_dtype="bfloat16",
            hf_max_new_tokens=320,
        )
    )
    remote = get_extractor(
        Settings(
            extractor_backend="remote_hf",
            remote_hf_url="",
            remote_hf_fallback_to_rule=True,
        )
    )
    assert isinstance(fallback, RuleFallbackExtractor)
    assert isinstance(hf, HFLoraExtractor)
    assert isinstance(remote, RemoteHFLoraExtractor)
    assert hf.torch_dtype == "bfloat16"
    assert hf.max_new_tokens == 320
    with pytest.raises(ValueError, match="REMOTE_HF_URL or CLOUD_LLM_API_KEY is required"):
        get_extractor(
            Settings(
                extractor_backend="remote_hf",
                remote_hf_url="",
                cloud_llm_api_key="",
                remote_hf_fallback_to_rule=False,
            )
        )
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
