"""Synapse API: FastAPI application factory."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import init_db
from .logging_conf import setup_logging
from .routers import api_keys, auth, health, org, runs, usage
from .settings import get_settings

log = logging.getLogger("synapse")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    setup_logging()
    try:
        init_db()
    except Exception:  # noqa: BLE001
        log.exception("database init failed")
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Synapse Orchestrator API",
        description="Self-architecting multi-agent orchestration as a service.",
        version="2.0.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(runs.router)
    app.include_router(org.router)
    app.include_router(api_keys.router)
    app.include_router(usage.router)
    app.include_router(health.router)
    return app


app = create_app()
