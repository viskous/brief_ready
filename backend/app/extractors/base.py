import json
import re
from abc import ABC, abstractmethod

from pydantic import ValidationError

from app.config import Settings, get_settings
from app.schemas import ExtractedPoint


class BaseExtractor(ABC):
    backend_name: str
    processing_location: str

    @abstractmethod
    def extract(self, message: str, project_type: str = "website") -> list[ExtractedPoint]:
        """Extract stated requirements and exclusions from a client message."""


def _strip_code_fences(text: str) -> str:
    fenced = re.search(r"```(?:json)?\s*(.*?)```", text, flags=re.DOTALL | re.IGNORECASE)
    if fenced:
        return fenced.group(1).strip()
    return text.strip()


def _extract_json_payload(text: str) -> object | None:
    cleaned = _strip_code_fences(text)
    candidates = [cleaned]
    if cleaned.startswith("{") and not cleaned.endswith("}"):
        candidates.append(f"{cleaned}}}")

    for candidate in candidates:
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            pass

    obj_match = re.search(r"(\{.*\}|\[.*\])", cleaned, flags=re.DOTALL)
    if not obj_match:
        return None
    try:
        return json.loads(obj_match.group(1))
    except json.JSONDecodeError:
        return None


def parse_extractor_json(raw_text: str) -> list[ExtractedPoint]:
    """Parse LLM JSON output into validated ExtractedPoint items."""
    payload = _extract_json_payload(raw_text)
    if payload is None:
        return []

    raw_points = payload.get("points", []) if isinstance(payload, dict) else payload
    if not isinstance(raw_points, list):
        return []

    parsed: list[ExtractedPoint] = []
    for item in raw_points:
        if not isinstance(item, dict):
            continue
        try:
            parsed.append(ExtractedPoint.model_validate(item))
        except ValidationError:
            continue
    return parsed


def get_extractor(settings: Settings | None = None) -> BaseExtractor:
    cfg = settings or get_settings()
    backend = cfg.extractor_backend.strip().lower()

    if backend == "rule_fallback":
        from app.extractors.rule_fallback import RuleFallbackExtractor

        return RuleFallbackExtractor()

    if backend == "hf_lora":
        from app.extractors.hf_lora import HFLoraExtractor

        return HFLoraExtractor(
            base_model=cfg.hf_base_model,
            adapter_path=cfg.hf_lora_adapter_path,
        )

    raise ValueError(f"Unsupported extractor_backend '{cfg.extractor_backend}'.")
