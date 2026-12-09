"""Health and readiness probes."""
from __future__ import annotations

from fastapi import APIRouter, Response, status
from sqlalchemy import text

from ..broker import redis_available
from ..database import SessionLocal
from ..settings import get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/ready")
def readiness(response: Response):
    checks = {}
    ok = True

    # Database connectivity check
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
            checks["db"] = "ok"
    except Exception:  # noqa: BLE001
        checks["db"] = "error: unavailable"
        ok = False

    # Redis (only required when configured)
    if get_settings().redis_url:
        try:
            checks["redis"] = "ok" if redis_available() else "error: unreachable"
            if checks["redis"] != "ok":
                ok = False
        except Exception:  # noqa: BLE001
            checks["redis"] = "error: unavailable"
            ok = False

    if not ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return {"status": "ready" if ok else "not_ready", "checks": checks}
