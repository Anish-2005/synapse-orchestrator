"""Naive-UTC datetime helpers (SQLite stores naive; keep everything consistent)."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def utcnow_plus(days: int) -> datetime:
    return utcnow() + timedelta(days=days)
