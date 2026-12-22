import secrets
from typing import Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: Literal["development", "test", "production"] = "development"
    database_url: str = "sqlite:///./veya.db"
    secret_key: SecretStr = Field(
        default_factory=lambda: SecretStr(secrets.token_urlsafe(48))
    )
    access_token_expire_minutes: int = Field(default=30, gt=0, le=1440)
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    model_config = SettingsConfigDict(
        env_prefix="VEYA_",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @model_validator(mode="after")
    def require_production_secret(self) -> "Settings":
        if self.app_env == "production" and "secret_key" not in self.model_fields_set:
            raise ValueError("VEYA_SECRET_KEY must be configured in production.")

        if len(self.secret_key.get_secret_value()) < 32:
            raise ValueError("VEYA_SECRET_KEY must be at least 32 characters.")

        return self


settings = Settings()
