from fastapi import Depends

from app.config import Settings, get_settings
from app.db.repository import BriefRepository
from app.extractors.base import BaseExtractor, get_extractor


def get_app_settings() -> Settings:
    return get_settings()


def get_brief_repository(settings: Settings = Depends(get_app_settings)) -> BriefRepository:
    return BriefRepository(settings.database_path)


def get_active_extractor(settings: Settings = Depends(get_app_settings)) -> BaseExtractor:
    return get_extractor(settings)
