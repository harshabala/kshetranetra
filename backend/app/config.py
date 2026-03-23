from pydantic import ConfigDict
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    model_config = ConfigDict(env_file=".env")

    database_url: str = "postgresql://kn_user:kn_dev_password@localhost:5432/kshetranetra"
    llm_provider: str = "ollama"
    llm_model: str = "llama3.1"
    llm_api_key: str = ""
    llm_base_url: str | None = None
    enable_external_enrichment: bool = False
    enable_country_metrics_refresh: bool = False
    enable_news_context: bool = False
    enable_conflict_context: bool = False
    world_bank_refresh_max_age_hours: int = 24
    news_context_max_items: int = 5
    news_context_lookback_days: int = 7
    conflict_context_source: str = "gdelt"
    acled_base_url: str | None = None
    gdelt_base_url: str | None = None
    enable_sipri_refresh: bool = False
    enable_iiss_refresh: bool = False
    enrichment_refresh_interval_hours: int = 24


settings = Settings()
