"""Synapse API configuration."""
from __future__ import annotations

from functools import lru_cache
from urllib.parse import urlsplit

from pydantic import AliasChoices, Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore", hide_input_in_errors=True,
        populate_by_name=True,
    )

    # --- providers ------------------------------------------------------
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"

    # --- firebase auth ----------------------------------------------------
    # Project id shown in the Firebase console. Empty disables /auth/firebase.
    firebase_project_id: str = ""

    # --- infrastructure -------------------------------------------------
    database_url: str = Field(
        default="sqlite:///./synapse.db", validation_alias=AliasChoices("DATABASE_URL", "POSTGRES_URL")
    )
    redis_url: str = ""
    celery_broker_url: str = ""  # defaults to redis_url if unset

    # --- auth ------------------------------------------------------------
    jwt_secret: str = "dev-secret-change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    # --- app -------------------------------------------------------------
    frontend_url: str = "http://localhost:3000"
    environment: str = "development"
    vercel: bool = False
    vercel_project_production_url: str = ""
    vercel_url: str = ""
    # auto -> celery if a broker is configured, else run inline in-process
    job_dispatch: str = "auto"  # auto | celery | vercel | inline

    # --- limits ----------------------------------------------------------
    max_task_length: int = 20000
    max_iterations_default: int = 3
    max_iterations_limit: int = 10

    @model_validator(mode="after")
    def validate_deployment(self) -> Settings:
        if self.vercel and self.frontend_url == "http://localhost:3000":
            hostname = self.vercel_project_production_url or self.vercel_url
            if hostname:
                self.frontend_url = f"https://{hostname}"
        if not self.is_production:
            return self
        if len(self.jwt_secret) < 32 or self.jwt_secret in {
            "dev-secret-change-me-in-production",
            "change-me-to-a-long-random-string",
            "synapse-local-docker-only-change-before-deploying",
            "synapse-local-dev-only-change-before-deploying",
        }:
            raise ValueError("Production requires a unique JWT_SECRET of at least 32 characters")
        if self.database_url.split(":", 1)[0].split("+", 1)[0] != "postgresql":
            raise ValueError("Production requires a PostgreSQL DATABASE_URL")
        if self.vercel and self.dispatch_mode != "vercel":
            raise ValueError("Vercel deployments require Vercel Queues dispatch")
        if not self.vercel and (self.dispatch_mode != "celery" or not self.broker_url or not self.redis_url):
            raise ValueError("Production requires Redis and Celery dispatch")
        origin = urlsplit(self.frontend_url)
        if origin.scheme != "https" or not origin.hostname or origin.path or origin.query or origin.fragment:
            raise ValueError("Production requires an HTTPS FRONTEND_URL origin")
        return self

    @property
    def broker_url(self) -> str:
        return self.celery_broker_url or self.redis_url

    @property
    def is_production(self) -> bool:
        return self.vercel or self.environment == "production"

    @property
    def dispatch_mode(self) -> str:
        if self.job_dispatch != "auto":
            return self.job_dispatch
        if self.vercel:
            return "vercel"
        return "celery" if self.broker_url else "inline"


@lru_cache
def get_settings() -> Settings:
    return Settings()


def reset_settings() -> None:
    get_settings.cache_clear()
