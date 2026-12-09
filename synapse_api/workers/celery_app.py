"""Celery application for the Synapse worker."""
from __future__ import annotations

from celery import Celery

from ..settings import get_settings

settings = get_settings()


def make_celery() -> Celery:
    app = Celery(
        "synapse",
        broker=settings.broker_url or "memory://",
        backend=settings.broker_url or "rpc://",
        include=["synapse_api.workers.tasks"],
    )
    app.conf.update(
        task_serializer="json",
        result_serializer="json",
        accept_content=["json"],
        task_track_started=True,
        worker_prefetch_multiplier=1,
        broker_connection_retry_on_startup=True,
    )
    return app


celery_app = make_celery()
