"""
Event layer backed by SQLAlchemy.

Every orchestration event is appended to the run's event list (the source of
truth for live streaming and replay) and the side-effect rows (`iterations`,
`runs`) are maintained from the same stream. Redis pub/sub remains a fast
delivery accelerator on top; if Redis is unavailable the WebSocket handler
falls back to polling the DB.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from .broker import publish_event
from . import database as _db
from .models import Event, Iteration, Run
from .repo import event_repo, iteration_repo, run_repo
from .timeutil import utcnow

log = logging.getLogger("synapse.events")


def _apply_side_effects(db, event: Dict[str, Any]) -> None:
    etype = event.get("type")
    run_id = event.get("run_id")
    iteration = event.get("iteration")

    if etype == "run.started":
        run = run_repo.get(db, run_id)
        if run and run.status == "queued":
            run.status = "running"
            run_repo.save(db, run)

    elif etype == "iteration.started" and iteration:
        _iteration_for(db, run_id, iteration)
        run = run_repo.get(db, run_id)
        if run:
            run.current_iteration = iteration
            run_repo.save(db, run)

    elif etype == "plan.generated" and iteration:
        row = _iteration_for(db, run_id, iteration)
        row.plan_json = event.get("plan")
        iteration_repo.save(db, row)

    elif etype == "synthesis.completed" and iteration:
        row = _iteration_for(db, run_id, iteration)
        row.report = event.get("report")
        iteration_repo.save(db, row)

    elif etype == "critic.verdict" and iteration:
        row = _iteration_for(db, run_id, iteration)
        row.verdict_json = {
            "passed": event.get("passed"),
            "score": event.get("score"),
            "feedback": event.get("feedback", ""),
        }
        iteration_repo.save(db, row)

    elif etype == "iteration.completed" and iteration:
        row = _iteration_for(db, run_id, iteration)
        row.accepted = bool(event.get("accepted"))
        iteration_repo.save(db, row)
        run = run_repo.get(db, run_id)
        if run:
            run.iterations_completed = iteration
            run_repo.save(db, run)


def _iteration_for(db, run_id: str, number: int) -> Iteration:
    row = iteration_repo.get_by_run_and_number(db, run_id, number)
    if row is None:
        row = Iteration(run_id=run_id, iteration_number=number)
        iteration_repo.save(db, row)
    return row


def persist_and_publish(event: Dict[str, Any]) -> Dict[str, Any]:
    """
    Append one orchestration event (plus its side effects) to the DB and
    publish it to the run's Redis channel. Returns the serialized event dict.
    """
    run_id = event.get("run_id", "")
    db = _db.SessionLocal()
    try:
        row: Event = event_repo.add_event(db, run_id, event.get("type", ""), event)
        _apply_side_effects(db, event)
    finally:
        db.close()

    serialized = {
        "id": row.id,
        "run_id": row.run_id,
        "type": row.type,
        "ts": event.get("ts") or row.created_at.timestamp(),
        "payload": event,
    }

    publish_event(row.run_id, serialized)
    return serialized


def get_events_after(run_id: str, after_id: int, limit: int = 200) -> List[Dict[str, Any]]:
    db = _db.SessionLocal()
    try:
        rows = event_repo.get_events_after(db, run_id, after_id, limit)
        return [serialize_event(r) for r in rows]
    finally:
        db.close()


def serialize_event(row: Event) -> Dict[str, Any]:
    return {
        "id": row.id,
        "run_id": row.run_id,
        "type": row.type,
        "ts": (row.payload_json or {}).get("ts", row.created_at.timestamp()),
        "payload": row.payload_json or {},
    }


def load_run(run_id: str) -> Optional[Run]:
    db = _db.SessionLocal()
    try:
        return run_repo.get(db, run_id)
    finally:
        db.close()

