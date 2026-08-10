"""Synapse API configuration."""
from __future__ import annotations

import os
from functools import lru_cache
from typing import Optional

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # --- providers ------------------------------------------------------
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"

    # --- firebase auth ----------------------------------------------------
    # Project id shown in the Firebase console. Empty disables /auth/firebase.
    firebase_project_id: str = "synapse-8ebfb"

    # --- infrastructure -------------------------------------------------
    database_url: str = "sqlite:///./synapse.db"
    redis_url: str = ""
    celery_broker_url: str = ""  # defaults to redis_url if unset

    # --- auth ------------------------------------------------------------
    jwt_secret: str = "dev-secret-change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    # --- app -------------------------------------------------------------
    frontend_url: str = "http://localhost:5173"
    environment: str = "development"
    # auto -> celery if a broker is configured, else run inline in-process
    job_dispatch: str = "auto"  # auto | celery | inline

    # --- limits ----------------------------------------------------------
    max_task_length: int = 20000
    max_iterations_default: int = 3
    max_iterations_limit: int = 10

    @property
    def broker_url(self) -> str:
        return self.celery_broker_url or self.redis_url

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def dispatch_mode(self) -> str:
        if self.job_dispatch != "auto":
            return self.job_dispatch
        return "celery" if self.broker_url else "inline"


@lru_cache
def get_settings() -> Settings:
    return Settings()


def reset_settings() -> None:
    get_settings.cache_clear()
