"""FastAPI dependencies: authentication (JWT or API key), org scoping, rate limiting."""
from __future__ import annotations

import logging
import threading
import time
from dataclasses import dataclass
from typing import Optional

from fastapi import Depends, Header, HTTPException, Request, status

from . import database as _db
from .models import ApiKey, User
from .repo import org_repo, user_repo
from .security import decode_access_token, hash_api_key
from .settings import get_settings
from .timeutil import utcnow

log = logging.getLogger("synapse.auth")


@dataclass
class Principal:
    org_id: str
    role: str
    user_id: Optional[str] = None
    email: Optional[str] = None
    source: str = "jwt"  # jwt | api_key


def _from_jwt(token: str) -> Optional[Principal]:
    payload = decode_access_token(token)
    if not payload:
        return None
    db = _db.SessionLocal()
    try:
        user = db.query(User).filter(User.id == payload.get("sub")).first()
    finally:
        db.close()
    if user is None:
        return None
    return Principal(
        org_id=user.org_id,
        user_id=user.id,
        role=user.role,
        email=user.email,
        source="jwt",
    )


def _from_api_key(token: str) -> Optional[Principal]:
    db = _db.SessionLocal()
    try:
        key = db.query(ApiKey).filter(ApiKey.key_hash == hash_api_key(token)).first()
        if key is None or key.revoked_at is not None:
            return None
        key.last_used_at = utcnow()
        db.add(key)
        db.commit()
        return Principal(org_id=key.org_id, role=key.role, user_id=None, source="api_key")
    finally:
        db.close()


def authenticate_token(token: str) -> Optional[Principal]:
    """Validate a raw token (JWT or API key) for WebSocket/stream auth."""
    if not token:
        return None
    return _from_jwt(token) or _from_api_key(token)


def get_principal(
    authorization: Optional[str] = Header(default=None),
    x_api_key: Optional[str] = Header(default=None),
) -> Principal:
    """Resolve the caller from a JWT bearer token or an API key."""
    token = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization[7:].strip()
    elif x_api_key:
        token = x_api_key.strip()

    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing credentials")

    principal = authenticate_token(token)
    if principal is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return principal


def require_admin(principal: Principal = Depends(get_principal)) -> Principal:
    if principal.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin role required")
    return principal


def current_user(principal: Principal = Depends(get_principal)):
    if principal.user_id is None:
        return None
    db = _db.SessionLocal()
    try:
        return db.query(User).filter(User.id == principal.user_id).first()
    finally:
        db.close()


# --- per-org rate limiting ----------------------------------------------------
class _InProcessLimiter:
    """Sliding-window in-process rate limiter used when Redis is unavailable."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._buckets: dict[str, list[float]] = {}

    def check(self, org_id: str, limit: int) -> bool:
        now = time.monotonic()
        with self._lock:
            timestamps = [t for t in self._buckets.get(org_id, []) if now - t < 60]
            if len(timestamps) >= limit:
                self._buckets[org_id] = timestamps
                return False
            timestamps.append(now)
            self._buckets[org_id] = timestamps
            return True


_in_process = _InProcessLimiter()


def enforce_rate_limit(
    principal: Principal = Depends(get_principal),
    request: Request = None,
) -> None:
    """Per-org requests/minute limit. Uses Redis counters when available."""
    db = _db.SessionLocal()
    try:
        from .repo import org_repo as _org_repo
        org = _org_repo.get_organization(db, principal.org_id)
    finally:
        db.close()

    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    limit = org.rate_limit_per_min

    settings = get_settings()
    if settings.redis_url:
        try:
            import redis

            client = redis.Redis.from_url(settings.redis_url, decode_responses=True)
            bucket = f"synapse:rl:{principal.org_id}:{int(time.time() // 60)}"
            current = client.incr(bucket)
            if current == 1:
                client.expire(bucket, 70)
            if current > limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Org rate limit ({limit} req/min) exceeded",
                )
            return
        except HTTPException:
            raise
        except Exception:  # noqa: BLE001
            log.warning("redis rate limit unavailable; using in-process limiter")

    if not _in_process.check(principal.org_id, limit):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Org rate limit ({limit} req/min) exceeded",
        )

