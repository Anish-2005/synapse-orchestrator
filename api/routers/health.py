"""Health and readiness probes."""
from __future__ import annotations

from fastapi import APIRouter, Response, status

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
        db = SessionLocal()
        try:
            db.execute(__import__("sqlalchemy").text("SELECT 1"))
            checks["db"] = "ok"
        finally:
            db.close()
    except Exception as exc:  # noqa: BLE001
        checks["db"] = f"error: {exc}"
        ok = False

    # Redis (only required when configured)
    if get_settings().redis_url:
        try:
            checks["redis"] = "ok" if redis_available() else "error: unreachable"
            if checks["redis"] != "ok":
                ok = False
        except Exception as exc:  # noqa: BLE001
            checks["redis"] = f"error: {exc}"
            ok = False

    if not ok:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return {"status": "ready" if ok else "not_ready", "checks": checks}
