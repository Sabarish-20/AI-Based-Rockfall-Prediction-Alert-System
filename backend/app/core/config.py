from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Backend config, read from environment / .env.

    DATABASE_URL should point at the same Postgres instance Supabase
    provisions for this project (Project Settings -> Database -> Connection
    string, "Session pooler" or direct connection both work for a demo).
    """

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "PitGuard API"
    environment: str = "development"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/pitguard"

    # Supabase project settings (Project Settings -> API).
    supabase_url: str = ""
    supabase_jwt_secret: str = ""  # "Legacy JWT secret" -- used to verify auth tokens with HS256.

    cors_origins: list[str] = ["*"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
