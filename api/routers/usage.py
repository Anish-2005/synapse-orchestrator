"""Usage/cost aggregation for an org."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import Principal, get_principal
from ..models import Run
from ..schemas import UsageSummaryOut

router = APIRouter(prefix="/api/v1/usage", tags=["usage"])


@router.get("/summary", response_model=UsageSummaryOut)
def usage_summary(
    principal: Principal = Depends(get_principal),
    db: Session = Depends(get_db),
    days: int = Query(default=30, ge=1, le=365),
):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    base = select(Run).where(Run.org_id == principal.org_id, Run.created_at >= since)

    total_tokens, tokens_in, tokens_out, total_cost, total_runs, runs_passed = db.execute(
        select(
            func.coalesce(func.sum(Run.total_tokens), 0),
            func.coalesce(func.sum(Run.tokens_in), 0),
            func.coalesce(func.sum(Run.tokens_out), 0),
            func.coalesce(func.sum(Run.total_cost), 0),
            func.count(Run.id),
            func.coalesce(func.sum(func.cast(Run.passed, func.Integer)), 0),
        ).select_from(base.subquery())
    ).one()

    per_day_rows = db.execute(
        select(
            func.date(Run.created_at).label("day"),
            func.count(Run.id),
            func.coalesce(func.sum(Run.total_tokens), 0),
            func.coalesce(func.sum(Run.total_cost), 0),
        )
        .where(Run.org_id == principal.org_id, Run.created_at >= since)
        .group_by(func.date(Run.created_at))
        .order_by(func.date(Run.created_at).desc())
    ).all()

    per_model_rows = db.execute(
        select(
            func.coalesce(Run.model, "unknown"),
            func.count(Run.id),
            func.coalesce(func.sum(Run.tokens_in), 0),
            func.coalesce(func.sum(Run.tokens_out), 0),
            func.coalesce(func.sum(Run.total_cost), 0),
        )
        .where(Run.org_id == principal.org_id, Run.created_at >= since)
        .group_by(Run.model)
    ).all()

    per_status_rows = db.execute(
        select(Run.status, func.count(Run.id))
        .where(Run.org_id == principal.org_id, Run.created_at >= since)
        .group_by(Run.status)
    ).all()

    return UsageSummaryOut(
        days=days,
        total_runs=int(total_runs),
        total_tokens=int(total_tokens),
        tokens_in=int(tokens_in),
        tokens_out=int(tokens_out),
        total_cost=round(float(total_cost), 6),
        runs_passed=int(runs_passed),
        per_day=[
            {"date": str(day), "runs": int(n), "tokens": int(t), "cost": round(float(c), 6)}
            for day, n, t, c in per_day_rows
        ],
        per_model=[
            {"model": m, "runs": int(n), "tokens_in": int(ti), "tokens_out": int(to), "cost": round(float(c), 6)}
            for m, n, ti, to, c in per_model_rows
        ],
        per_status=[{"status": s, "runs": int(n)} for s, n in per_status_rows],
    )
