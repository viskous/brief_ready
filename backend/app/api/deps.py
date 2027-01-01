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
) -> BaseExtractor:
    return get_extractor(
        Settings(
            extractor_backend=backend,
            hf_base_model=base_model,
            hf_lora_adapter_path=adapter_path,
        )
    )


def get_active_extractor(settings: Settings = Depends(get_app_settings)) -> BaseExtractor:
    return _cached_extractor(
        settings.extractor_backend,
        settings.hf_base_model,
        settings.hf_lora_adapter_path,
    )
