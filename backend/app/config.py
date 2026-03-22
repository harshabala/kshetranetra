from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://kn_user:kn_dev_password@localhost:5432/kshetranetra"
    llm_provider: str = "ollama"
    llm_model: str = "llama3.1"
    llm_api_key: str = ""
    llm_base_url: str | None = None

    class Config:
        env_file = ".env"


settings = Settings()
