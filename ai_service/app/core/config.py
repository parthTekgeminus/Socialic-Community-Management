from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    gemini_api_key: str = ""
    embedding_model: str = "gemini-embedding-2"
    embedding_dim: int = 1536
    summary_model: str = "gemini-3.8-flash"
    ai_internal_token: str
    allow_offline_fallback: bool = True
    rrf_k: int = 60
    candidate_limit: int = 20
    default_top_k: int = 8
    min_vector_similarity: float = 0.55
    max_similarity_drop: float = 0.08
    facet_cache_ttl_seconds: int = 60


settings = Settings()
