from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "BriefReady API"
    app_version: str = "0.1.0"
    api_prefix: str = "/api/v1"

    # Extractor configuration ("rule_fallback", "hf_lora", or "remote_hf")
    extractor_backend: str = "rule_fallback"
    hf_base_model: str = "Qwen/Qwen2.5-1.5B-Instruct"
    hf_lora_adapter_path: str = ""
    hf_torch_dtype: str = "auto"
    hf_max_new_tokens: int = 384
    remote_hf_url: str = ""
    remote_hf_token: str = ""
    remote_hf_timeout_seconds: float = 30.0
    remote_hf_fallback_to_rule: bool = True
    cloud_llm_url: str = "https://api.groq.com/openai/v1/chat/completions"
    cloud_llm_api_key: str = ""
    cloud_llm_model: str = "openai/gpt-oss-20b"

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