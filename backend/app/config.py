from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "BriefReady API"
    app_version: str = "0.1.0"
    api_prefix: str = "/api/v1"

    # Extractor configuration ("rule_fallback" for offline/dev, "hf_lora" for fine-tuned model)
    extractor_backend: str = "rule_fallback"
    hf_base_model: str = "Qwen/Qwen2.5-1.5B-Instruct"
    hf_lora_adapter_path: str = ""

    # SQLite stores ONLY approved structured briefs (never raw client messages)
    database_path: str = "briefready.db"

    # Allowed frontend URLs (React dev server runs on port 5173 by default)
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()