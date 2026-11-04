"""Usage/cost aggregation for an org."""
from __future__ import annotations

from datetime import timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, get_principal
from ..repo import run_repo
from ..schemas import UsageSummaryOut
from ..timeutil import utcnow

router = APIRouter(prefix="/api/v1/usage", tags=["usage"])


@router.get("/summary", response_model=UsageSummaryOut)
def usage_summary(
    principal: Principal = Depends(get_principal),
    days: int = Query(default=30, ge=1, le=365),
    db: Session = Depends(get_db),
):
    since = utcnow() - timedelta(days=days)
    runs = run_repo.list_all_since(db, principal.org_id, since=since)

    total_tokens = sum(r.total_tokens for r in runs)
    tokens_in = sum(r.tokens_in for r in runs)
    tokens_out = sum(r.tokens_out for r in runs)
    total_cost = round(sum(r.total_cost for r in runs), 6)
    total_runs = len(runs)
    runs_passed = sum(1 for r in runs if r.passed)

    per_day: dict[str, dict] = {}
    per_model: dict[str, dict] = {}
    per_status: dict[str, int] = {}
    for r in runs:
        day = r.created_at.date().isoformat()
        d = per_day.setdefault(day, {"runs": 0, "tokens": 0, "cost": 0.0})
        d["runs"] += 1
        d["tokens"] += r.total_tokens
        d["cost"] = round(d["cost"] + r.total_cost, 6)

        model = r.model or "unknown"
        m = per_model.setdefault(model, {"runs": 0, "tokens_in": 0, "tokens_out": 0, "cost": 0.0})
        m["runs"] += 1
        m["tokens_in"] += r.tokens_in
        m["tokens_out"] += r.tokens_out
        m["cost"] = round(m["cost"] + r.total_cost, 6)

        per_status[r.status] = per_status.get(r.status, 0) + 1

    return UsageSummaryOut(
        days=days,
        total_runs=total_runs,
        total_tokens=total_tokens,
        tokens_in=tokens_in,
        tokens_out=tokens_out,
        total_cost=total_cost,
        runs_passed=runs_passed,
        per_day=[
            {"date": day, "runs": int(v["runs"]), "tokens": int(v["tokens"]), "cost": float(v["cost"])}
            for day, v in sorted(per_day.items(), reverse=True)
        ],
        per_model=[
            {"model": m, "runs": int(v["runs"]), "tokens_in": int(v["tokens_in"]),
             "tokens_out": int(v["tokens_out"]), "cost": float(v["cost"])}
            for m, v in per_model.items()
        ],
        per_status=[{"status": s, "runs": int(n)} for s, n in per_status.items()],
    )
