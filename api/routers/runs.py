"""Runs router: submit, list, detail, cancel, replay, and the live WebSocket stream."""
from __future__ import annotations

import asyncio
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import SessionLocal, get_db
from ..deps import Principal, authenticate_token, enforce_rate_limit, get_principal
from ..dispatcher import dispatch_run
from ..events import get_events_after
from ..models import Event, Organization, Run
from ..schemas import (
    EventOut,
    IterationOut,
    RunCreatedOut,
    RunCreateRequest,
    RunDetailOut,
    RunListOut,
    RunOut,
)

log = logging.getLogger("synapse.runs")
router = APIRouter(prefix="/api/v1/runs", tags=["runs"])

ACTIVE_STATUSES = ("queued", "running")
TERMINAL_RUN_STATUSES = ("completed", "failed", "cancelled")
POLL_INTERVAL = 0.25


@router.post("", response_model=RunCreatedOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(enforce_rate_limit)])
def create_run(
    req: RunCreateRequest,
    principal: Principal = Depends(get_principal),
    db: Session = Depends(get_db),
):
    task = req.task.strip()
    if not task:
        raise HTTPException(status_code=422, detail="Task must not be blank")

    active = db.execute(
        select(func.count()).select_from(Run).where(
            Run.org_id == principal.org_id, Run.status.in_(ACTIVE_STATUSES)
        )
    ).scalar_one()

    org = db.get(Organization, principal.org_id)
    if active >= org.max_concurrent_runs:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Org concurrent-run cap ({org.max_concurrent_runs}) reached",
        )

    run = Run(
        org_id=principal.org_id,
        user_id=principal.user_id,
        task=task,
        max_iterations=req.max_iterations,
        status="queued",
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    dispatch_run(run.id)
    return RunCreatedOut(run_id=run.id, status=run.status)


@router.get("", response_model=RunListOut)
def list_runs(
    principal: Principal = Depends(get_principal),
    db: Session = Depends(get_db),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    q = select(Run).where(Run.org_id == principal.org_id)
    if status_filter:
        q = q.where(Run.status == status_filter)

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    rows = db.execute(
        q.order_by(Run.created_at.desc()).offset((page - 1) * page_size).limit(page_size)
    ).scalars().all()

    return RunListOut(
        runs=[RunOut.model_validate(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{run_id}", response_model=RunDetailOut)
def get_run(run_id: str, principal: Principal = Depends(get_principal), db: Session = Depends(get_db)):
    run = db.get(Run, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")

    events_count = db.execute(
        select(func.count()).select_from(Event).where(Event.run_id == run_id)
    ).scalar_one()

    return RunDetailOut(
        **RunOut.model_validate(run).model_dump(),
        iterations=[_iteration_out(i) for i in run.iterations],
        events_count=events_count,
    )


def _iteration_out(row) -> IterationOut:
    return IterationOut(
        iteration_number=row.iteration_number,
        plan=row.plan_json,
        report=row.report,
        verdict=row.verdict_json,
        trace=row.trace_json,
        accepted=row.accepted,
        created_at=row.created_at,
    )


@router.delete("/{run_id}", status_code=status.HTTP_202_ACCEPTED)
def cancel_run(run_id: str, principal: Principal = Depends(get_principal), db: Session = Depends(get_db)):
    run = db.get(Run, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")
    if run.status not in ACTIVE_STATUSES:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Run is not cancellable")
    run.status = "cancelled"
    db.commit()
    log.info("run cancelled", extra={"run_id": run_id})
    return {"run_id": run_id, "status": "cancelled"}


@router.get("/{run_id}/events", response_model=list[EventOut])
def list_events(
    run_id: str,
    principal: Principal = Depends(get_principal),
    db: Session = Depends(get_db),
    after_id: int = Query(default=0, ge=0),
    limit: int = Query(default=200, ge=1, le=1000),
):
    run = db.get(Run, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")
    events = get_events_after(db, run_id, after_id, limit)
    return events


# ---------------------------------------------------------------------------
# Live stream. WebSocket because the flagship UI updates the graph in real
# time as events arrive; every event is also durable in Postgres so a late
# joiner is backfilled from the DB and a missed Redis message is recovered by
# polling. Two delivery channels, one source of truth.
# ---------------------------------------------------------------------------
@router.websocket("/{run_id}/stream")
async def run_stream(websocket: WebSocket, run_id: str, token: str = Query(default="")):
    with SessionLocal() as db:
        principal = authenticate_token(token, db)
        run = db.get(Run, run_id)
        if principal is None or run is None or run.org_id != principal.org_id:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

    await websocket.accept()

    last_id = 0
    pubsub = await _redis_pubsub(run_id)

    try:
        while True:
            # fast path: redis pub/sub (with a short timeout so we also poll)
            if pubsub is not None:
                try:
                    msg = await asyncio.wait_for(pubsub.get_message(ignore_subscribe_messages=True), timeout=0.3)
                except asyncio.TimeoutError:
                    msg = None
                if msg and msg.get("type") == "message":
                    import json as _json

                    data = _json.loads(msg["data"])
                    if data.get("id", 0) > last_id:
                        await websocket.send_json(data)
                        last_id = data["id"]

            # durable path: poll the events table for anything missed
            with SessionLocal() as db:
                events = get_events_after(db, run_id, last_id)
                current = db.get(Run, run_id)
                run_status = current.status if current else "unknown"

            for event in events:
                await websocket.send_json(event)
                last_id = event["id"]

            if run_status in TERMINAL_RUN_STATUSES:
                # status is terminal and all persisted events have been delivered
                await asyncio.sleep(0.2)
                with SessionLocal() as db:
                    more = get_events_after(db, run_id, last_id)
                if not more:
                    break
            else:
                await asyncio.sleep(POLL_INTERVAL)
    except WebSocketDisconnect:
        pass
    finally:
        if pubsub is not None:
            try:
                await pubsub.unsubscribe()
            except Exception:  # noqa: BLE001
                pass


async def _redis_pubsub(run_id: str):
    from ..broker import channel_for, get_async_client

    client = get_async_client()
    if client is None:
        return None
    try:
        pubsub = client.pubsub()
        await pubsub.subscribe(channel_for(run_id))
        return pubsub
    except Exception:  # noqa: BLE001
        return None
