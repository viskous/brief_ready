import json
import logging
from collections.abc import Callable
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.extractors.base import BaseExtractor, parse_extractor_json
from app.extractors.hf_lora import build_extraction_messages
from app.extractors.rule_fallback import RuleFallbackExtractor
from app.schemas import ExtractedPoint

logger = logging.getLogger(__name__)


class RemoteHFLoraExtractor(BaseExtractor):
    """3-tier extractor: Colab Qwen LoRA -> Free Cloud LLM (Groq/Gemini) -> Rule fallback."""

    backend_name = "remote_hf"

    def __init__(
        self,
        endpoint_url: str = "",
        base_model: str = "Qwen/Qwen2.5-1.5B-Instruct",
        api_token: str = "",
        timeout_seconds: float = 30.0,
        max_new_tokens: int = 384,
        fallback_to_rule: bool = True,
        cloud_llm_url: str = "https://api.groq.com/openai/v1/chat/completions",
        cloud_llm_api_key: str = "",
        cloud_llm_model: str = "openai/gpt-oss-20b",
        transport_fn: Callable[[dict[str, object]], str] | None = None,
        cloud_transport_fn: Callable[[dict[str, object]], str] | None = None,
    ) -> None:
        self.endpoint_url = endpoint_url.strip()
        self.base_model = base_model
        self.api_token = api_token.strip()
        self.timeout_seconds = timeout_seconds
        self.max_new_tokens = max(64, max_new_tokens)
        self.fallback_to_rule = fallback_to_rule
        self.cloud_llm_url = cloud_llm_url.strip()
        self.cloud_llm_api_key = cloud_llm_api_key.strip()
        self.cloud_llm_model = cloud_llm_model.strip()
        self._transport_fn = transport_fn
        self._cloud_transport_fn = cloud_transport_fn
        self._fallback = RuleFallbackExtractor()

        if self.endpoint_url or self._transport_fn is not None:
            self.processing_location = f"remote_hf_model:{base_model}"
        elif self.cloud_llm_api_key or self._cloud_transport_fn is not None:
            self.processing_location = f"cloud_llm:{self.cloud_llm_model}"
        else:
            self.processing_location = self._fallback.processing_location

        has_remote = bool(self.endpoint_url or self._transport_fn is not None)
        has_cloud = bool(
            (self.cloud_llm_url and self.cloud_llm_api_key)
            or self._cloud_transport_fn is not None
        )
        if not has_remote and not has_cloud and not self.fallback_to_rule:
            raise ValueError(
                "REMOTE_HF_URL or CLOUD_LLM_API_KEY is required when "
                "EXTRACTOR_BACKEND=remote_hf and fallback_to_rule is false."
            )

    def _post_json(self, url: str, payload: dict[str, object], token: str = "") -> str:
        body = json.dumps(payload).encode("utf-8")
        headers = {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "BriefReady/0.1",
        }
        if token:
            headers["Authorization"] = f"Bearer {token}"

        req = Request(url, data=body, headers=headers, method="POST")
        try:
            with urlopen(req, timeout=self.timeout_seconds) as resp:
                return resp.read().decode("utf-8")
        except HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace").strip()
            raise RuntimeError(
                f"Model endpoint returned HTTP {exc.code}: {detail[:200]}"
            ) from exc
        except (URLError, TimeoutError, OSError) as exc:
            raise RuntimeError(f"Failed to reach model endpoint: {exc}") from exc

    def _extract_raw_output(self, response_text: str) -> str:
        if response_text.lstrip().startswith("<"):
            raise RuntimeError("Model endpoint returned HTML instead of JSON.")

        try:
            data = json.loads(response_text)
        except json.JSONDecodeError:
            return response_text

        if isinstance(data, dict):
            choices = data.get("choices")
            if isinstance(choices, list) and choices:
                first = choices[0]
                if isinstance(first, dict):
                    msg = first.get("message")
                    if isinstance(msg, dict) and isinstance(msg.get("content"), str):
                        return msg["content"]
            for key in ("raw_output", "output", "text"):
                val = data.get(key)
                if isinstance(val, str):
                    return val
        return response_text

    def _run_remote(self, messages: list[dict[str, str]]) -> list[ExtractedPoint]:
        payload: dict[str, object] = {
            "messages": messages,
            "max_new_tokens": self.max_new_tokens,
        }
        response_text = (
            self._transport_fn(payload)
            if self._transport_fn is not None
            else self._post_json(self.endpoint_url, payload, self.api_token)
        )
        return parse_extractor_json(self._extract_raw_output(response_text))

    def _run_cloud_llm(self, messages: list[dict[str, str]]) -> list[ExtractedPoint]:
        payload: dict[str, object] = {
            "model": self.cloud_llm_model,
            "messages": messages,
            "temperature": 0,
            "max_tokens": self.max_new_tokens,
        }
        response_text = (
            self._cloud_transport_fn(payload)
            if self._cloud_transport_fn is not None
            else self._post_json(self.cloud_llm_url, payload, self.cloud_llm_api_key)
        )
        return parse_extractor_json(self._extract_raw_output(response_text))

    def extract(self, message: str, project_type: str = "website") -> list[ExtractedPoint]:
        messages = build_extraction_messages(message, project_type)

        if self.endpoint_url or self._transport_fn is not None:
            try:
                return self._run_remote(messages)
            except RuntimeError as exc:
                logger.warning("Colab Qwen endpoint unavailable: %s", exc)

        if (self.cloud_llm_url and self.cloud_llm_api_key) or self._cloud_transport_fn is not None:
            try:
                return self._run_cloud_llm(messages)
            except RuntimeError as exc:
                if not self.fallback_to_rule:
                    raise
                logger.warning("Cloud LLM endpoint unavailable, using rule_fallback: %s", exc)

        if not self.fallback_to_rule:
            raise RuntimeError("No active remote or cloud model endpoint available.")
        return self._fallback.extract(message, project_type)
