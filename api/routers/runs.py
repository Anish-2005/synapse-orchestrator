"""Runs router: submit, list, detail, cancel, replay, and the live WebSocket stream."""
from __future__ import annotations

import asyncio
import logging
from contextlib import suppress
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from ..database import get_db
from ..deps import Principal, authenticate_token, enforce_rate_limit, get_principal
from ..dispatcher import dispatch_run
from ..events import get_events_after, load_run
from ..models import Run
from ..repo import event_repo, iteration_repo, org_repo, run_repo
from ..schemas import (
    EventOut,
    IterationOut,
    RunCreatedOut,
    RunCreateRequest,
    RunDetailOut,
    RunListOut,
    RunOut,
    RunUpdatesOut,
)
from ..settings import get_settings
from ..timeutil import utcnow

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

    active = run_repo.count_active_by_org(db, principal.org_id, ACTIVE_STATUSES)
    org = org_repo.get_organization(db, principal.org_id)
    if active >= org.max_concurrent_runs:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Org concurrent-run cap ({org.max_concurrent_runs}) reached",
        )

    run = run_repo.save(
        db,
        Run(
            org_id=principal.org_id,
            user_id=principal.user_id,
            task=task,
            max_iterations=req.max_iterations,
        ),
    )

    try:
        dispatch_run(run.id)
    except Exception as exc:  # queue or process could be unavailable
        log.exception("run dispatch failed", extra={"run_id": run.id})
        if run_repo.transition(
            db, run.id, ("queued",), "failed", finished_at=utcnow(), error="The run could not be queued."
        ):
            raise HTTPException(status_code=503, detail="The run queue is unavailable. Please try again.") from exc
    return RunCreatedOut(run_id=run.id, status=run.status)


@router.get("", response_model=RunListOut)
def list_runs(
    principal: Principal = Depends(get_principal),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, description="Filter runs by task keyword"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    total, rows = run_repo.list_by_org(
        db, principal.org_id, status_filter, search=search, offset=(page - 1) * page_size, limit=page_size
    )

    return RunListOut(
        runs=[RunOut.model_validate(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{run_id}", response_model=RunDetailOut)
def get_run(run_id: str, principal: Principal = Depends(get_principal), db: Session = Depends(get_db)):
    run = run_repo.get(db, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")

    return RunDetailOut(
        **RunOut.model_validate(run).model_dump(),
        iterations=[_iteration_out(i) for i in iteration_repo.list_by_run(db, run_id)],
        events_count=event_repo.count_events(db, run_id),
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


@router.get("/{run_id}/export")
def export_run_trace(
    run_id: str,
    principal: Principal = Depends(get_principal),
    db: Session = Depends(get_db),
):
    run = run_repo.get(db, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")

    iterations = iteration_repo.list_by_run(db, run_id)
    events = event_repo.get_events_after(db, run_id, 0, limit=5000)

    import json
    payload = {
        "run": RunOut.model_validate(run).model_dump(mode="json"),
        "iterations": [_iteration_out(i).model_dump(mode="json") for i in iterations],
        "events": [
            {
                "id": e.id,
                "type": e.type,
                "payload": e.payload_json,
                "created_at": e.created_at.isoformat() if e.created_at else None,
            }
            for e in events
        ],
    }

    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="synapse-run-{run_id}.json"'},
    )


@router.delete("/{run_id}", status_code=status.HTTP_202_ACCEPTED)
def cancel_run(run_id: str, principal: Principal = Depends(get_principal), db: Session = Depends(get_db)):
    run = run_repo.get(db, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")
    if not run_repo.transition(db, run.id, ACTIVE_STATUSES, "cancelled", finished_at=utcnow()):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Run is not cancellable")
    log.info("run cancelled", extra={"run_id": run_id})
    return {"run_id": run_id, "status": "cancelled"}


@router.get("/{run_id}/events", response_model=list[EventOut])
def list_events(
    run_id: str,
    principal: Principal = Depends(get_principal),
    after_id: int = Query(default=0, ge=0),
    limit: int = Query(default=200, ge=1, le=1000),
    db: Session = Depends(get_db),
):
    run = run_repo.get(db, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")
    return get_events_after(run_id, after_id, limit)


@router.get("/{run_id}/updates", response_model=RunUpdatesOut)
def run_updates(
    run_id: str,
    principal: Principal = Depends(get_principal),
    after_id: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    run = run_repo.get(db, run_id)
    if run is None or run.org_id != principal.org_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Run not found")
    return {"status": run.status, "events": get_events_after(run_id, after_id)}


# ---------------------------------------------------------------------------
# Live stream. WebSocket because the flagship UI updates the graph in real
# time as events arrive; every event is kept in the DB so a late joiner is
# backfilled from it and a missed Redis message is recovered by polling.
# Two delivery channels, one source of truth.
# ---------------------------------------------------------------------------
@router.websocket("/{run_id}/stream")
async def run_stream(websocket: WebSocket, run_id: str, token: str = Query(default="")):
    if not token and websocket.headers.get("origin") == get_settings().frontend_url:
        token = websocket.cookies.get("synapse_token", "")
    principal = authenticate_token(token)
    run = await run_in_threadpool(load_run, run_id) if principal else None

    if principal is None or run is None or run.org_id != principal.org_id:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    await websocket.accept()

    last_id = 0
    pubsub = await _redis_pubsub(run_id)
    disconnected = asyncio.create_task(_wait_for_disconnect(websocket))

    try:
        while not disconnected.done():
            # Redis wakes the loop. Only the database can advance the replay cursor.
            current = await run_in_threadpool(load_run, run_id)
            events = await run_in_threadpool(get_events_after, run_id, last_id)
            for event in events:
                await websocket.send_json(event)
                last_id = event["id"]
                if event["type"] == "run.stream_end":
                    await websocket.close()
                    return

            if len(events) == 200:
                continue
            if current is None or current.status in TERMINAL_RUN_STATUSES:
                # Allow a final event to arrive after the worker commits the status.
                await asyncio.sleep(POLL_INTERVAL)
                if not await run_in_threadpool(get_events_after, run_id, last_id, 1):
                    await websocket.close()
                    return
                continue

            if pubsub is not None:
                try:
                    await pubsub.get_message(ignore_subscribe_messages=True, timeout=POLL_INTERVAL)
                except Exception:  # Redis can restart while the stream is open.
                    with suppress(Exception):
                        await pubsub.aclose()
                    pubsub = None
            else:
                await asyncio.sleep(POLL_INTERVAL)
    except WebSocketDisconnect:
        pass
    finally:
        disconnected.cancel()
        with suppress(asyncio.CancelledError):
            await disconnected
        if pubsub is not None:
            with suppress(Exception):
                await pubsub.aclose()


async def _wait_for_disconnect(websocket: WebSocket) -> None:
    while (await websocket.receive())["type"] != "websocket.disconnect":
        pass


async def _redis_pubsub(run_id: str):
    from ..broker import channel_for, get_async_client

    client = get_async_client()
    if client is None:
        return None
    pubsub = client.pubsub()
    try:
        await pubsub.subscribe(channel_for(run_id))
        return pubsub
    except Exception:  # noqa: BLE001
        with suppress(Exception):
            await pubsub.aclose()
        return None
