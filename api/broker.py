"""
Pub/sub for the live-streaming endpoint.

Events are always persisted to Postgres first (that is the source of truth and
the replay path). Redis pub/sub is used as a fast delivery accelerator on top.
If Redis is unavailable, the WebSocket handler falls back to DB polling, so the
product keeps working with zero infrastructure beyond the database.
"""
from __future__ import annotations

import json
import logging
from typing import Any, Dict, Optional

from .settings import get_settings

log = logging.getLogger("synapse.broker")

_sync_client = None
_async_client = None


def channel_for(run_id: str) -> str:
    return f"synapse:run:{run_id}"


def get_sync_client():
    global _sync_client
    settings = get_settings()
    if not settings.redis_url:
        return None
    if _sync_client is None:
        import redis

        _sync_client = redis.Redis.from_url(settings.redis_url, decode_responses=True)
    return _sync_client


def get_async_client():
    global _async_client
    settings = get_settings()
    if not settings.redis_url:
        return None
    if _async_client is None:
        import redis.asyncio as aredis

        _async_client = aredis.Redis.from_url(settings.redis_url, decode_responses=True)
    return _async_client


def publish_event(run_id: str, event: Dict[str, Any]) -> None:
    """Publish a serialized event to the run's channel. Best-effort: persistence
    to the DB is authoritative, so a failed publish is not an error."""
    client = get_sync_client()
    if client is None:
        return
    try:
        client.publish(channel_for(run_id), json.dumps(event, default=str))
    except Exception:  # noqa: BLE001
        log.warning("redis publish failed (falling back to DB poll)", extra={"run_id": run_id})


def redis_available() -> bool:
    client = get_sync_client()
    if client is None:
        return False
    try:
        return bool(client.ping())
    except Exception:  # noqa: BLE001
        return False
