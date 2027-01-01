from functools import lru_cache

from fastapi import Depends

from app.config import Settings, get_settings
from app.db.repository import BriefRepository
from app.extractors.base import BaseExtractor, get_extractor


def get_app_settings() -> Settings:
    return get_settings()


def get_brief_repository(settings: Settings = Depends(get_app_settings)) -> BriefRepository:
    return BriefRepository(settings.database_path)


@lru_cache(maxsize=1)
def _cached_extractor(
    backend: str,
    base_model: str,
    adapter_path: str,
    torch_dtype: str,
    max_new_tokens: int,
    remote_hf_url: str,
    remote_hf_token: str,
    remote_hf_timeout_seconds: float,
    remote_hf_fallback_to_rule: bool,
    cloud_llm_url: str,
    cloud_llm_api_key: str,
    cloud_llm_model: str,
) -> BaseExtractor:
    return get_extractor(
        Settings(
            extractor_backend=backend,
            hf_base_model=base_model,
            hf_lora_adapter_path=adapter_path,
            hf_torch_dtype=torch_dtype,
            hf_max_new_tokens=max_new_tokens,
            remote_hf_url=remote_hf_url,
            remote_hf_token=remote_hf_token,
            remote_hf_timeout_seconds=remote_hf_timeout_seconds,
            remote_hf_fallback_to_rule=remote_hf_fallback_to_rule,
            cloud_llm_url=cloud_llm_url,
            cloud_llm_api_key=cloud_llm_api_key,
            cloud_llm_model=cloud_llm_model,
        )
    )


def get_active_extractor(settings: Settings = Depends(get_app_settings)) -> BaseExtractor:
    return _cached_extractor(
        settings.extractor_backend,
        settings.hf_base_model,
        settings.hf_lora_adapter_path,
        settings.hf_torch_dtype,
        settings.hf_max_new_tokens,
        settings.remote_hf_url,
        settings.remote_hf_token,
        settings.remote_hf_timeout_seconds,
        settings.remote_hf_fallback_to_rule,
        settings.cloud_llm_url,
        settings.cloud_llm_api_key,
        settings.cloud_llm_model,
    )
