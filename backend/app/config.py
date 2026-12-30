"""Environment-backed application configuration. All secrets remain server-side."""

from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # App
    app_env: str = "development"
    app_host: str = "0.0.0.0"
    app_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    cors_origin_regex: str = ""

    # MongoDB (supports MONGODB_URI or Railway's default MONGO_URL)
    mongodb_uri: str = ""
    mongo_url: str = ""
    mongodb_db_name: str = "briefready"

    # Clerk JWT Verification
    clerk_secret_key: str = ""
    clerk_issuer: str = ""
    clerk_jwks_url: str = ""
    clerk_audience: str = ""
    allow_dev_auth_fallback: bool = True

    # Secure Judge Demo Mode (isolated read-only workspace via short-lived HMAC token)
    demo_mode_enabled: bool = True
    demo_session_secret: str = ""
    demo_session_ttl_minutes: int = 120
    demo_rate_limit_per_min: int = 30
    demo_owner_id: str = "__briefready_demo__"

    # AI Pipeline — Generative Model API
    llm_provider: str = "gemini"  # gemini | openai
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    # AI Pipeline — BERT Classifier
    enable_bert: bool = False
    bert_model_name: str = "distilbert-base-uncased"
    bert_classifier_endpoint: str = ""

    # AI Pipeline — RAG
    enable_rag: bool = True
    rag_max_docs: int = 4

    @property
    def effective_mongodb_uri(self) -> str:
        return self.mongodb_uri.strip() or self.mongo_url.strip()

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def clerk_issuer_normalized(self) -> str:
        return self.clerk_issuer.strip().rstrip("/")

    @property
    def clerk_jwks_url_normalized(self) -> str:
        return self.clerk_jwks_url.strip()

    @property
    def clerk_configured(self) -> bool:
        return bool(
            self.clerk_jwks_url_normalized.startswith("https://")
            and self.clerk_issuer_normalized.startswith("https://")
        )

    @property
    def gemini_key_format_valid(self) -> bool:
        key = self.gemini_api_key.strip()
        return key.startswith(("AIza", "AQ.")) and len(key) >= 20

    @property
    def llm_configured(self) -> bool:
        if self.llm_provider.lower() == "openai":
            return bool(self.openai_api_key.strip())
        return self.gemini_key_format_valid


@lru_cache
def get_settings() -> Settings:
    return Settings()
