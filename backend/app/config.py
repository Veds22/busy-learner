from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Database
    database_url: str

    # JWT
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7

    # CORS
    frontend_url: str = "http://localhost:5173"

    # AI
    ai_api_key: str = ""
    ai_provider: str = "gemini"           # gemini | openai | anthropic | groq | ...
    ai_model: str = "gemini-2.0-flash"    # model name for the chosen provider

    # Debug 
    debug: bool = False
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
    )


settings = Settings()